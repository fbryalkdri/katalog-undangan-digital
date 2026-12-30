import {useEffect,useState,type CSSProperties,type MouseEvent,type ReactNode} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import ContohLogo from '../../../../../_shared/components/ContohLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,instagramUrl,roman,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Candles,Chandelier,Drapes,EventMark,GiltFrame,MirrorPhoto,Monogram,Ornament,Script,aos,longestWord} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** The reference's save-the-date: plain gold numerals counting down, each rising 200ms after the last. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="tr-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index} {...aos('fade-up',1200,100+index*200)}><dd>{String(value).padStart(2,'0')}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="tr-button tr-button-dark" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="tr-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
/** Weekday, then day | month | year inside the gilt frame. */
function DateBox({iso,locale}:{iso:string;locale:Locale}){
  const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
  const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone:'Asia/Jakarta',...options}).format(date);
  return <div className="tr-datebox"><Ornament name="tr-cartouche" motion={aos('zoom-out',1400,800)}/><p className="tr-datebox-day" {...aos('zoom-in',1000)}>{part({weekday:'long'})}</p><p className="tr-date-crest" {...aos('zoom-in',1000)}><span>{part({day:'2-digit'})}</span><span>{part({month:'long'})}</span><span>{part({year:'numeric'})}</span></p></div>;
}
function EventBlock({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className={`tr-event tr-event-${id}`}>
    <EventMark id={id}/>
    <h3 className="tr-script" {...aos('zoom-in',1000,450)}>{event.title||t[id]}</h3>
    {event.time&&<p className="tr-event-time" {...aos('zoom-in',1000,450)}>{event.time}</p>}
    <p className="tr-venue" {...aos('zoom-in',1000)}>{event.venue}</p>
    {event.address&&<p className="tr-address" {...aos('zoom-in',1000)}>{event.address}</p>}
    <div className="tr-actions" {...aos('zoom-in',1000)}>{maps&&<a className="tr-text-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="tr-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
  </article>;
}

const DAY=['akad','resepsi','dresscode'];
/** Whether this section opens a run of the wedding day's pages; the run shares one standing frame. */
const opensDay=(id:string,ids:string[])=>!DAY.includes(ids[ids.indexOf(id)-1]??'');
/** The panel's shaped top (400×130): a dome over two stepped shoulders. Everything outside it is painted burgundy. */
const SHOULDERS='M0 0H400V131H390V118Q390 100 372 100H370V92Q370 74 352 74H324C292 28 246 8 200 8S108 28 76 74H48Q30 74 30 92V100H28Q10 100 10 118V131H0Z';
/**
 * The wedding day: an ivory panel between curtains that stands still while the day's pages scroll through it. The panel
 * lies behind the words, the burgundy surround and the curtains in front of them; both stay for the whole run of pages
 * (--tr-day is measured by useTimelessMotion).
 */
function DayFrame(){
  return <><div className="tr-day-rail tr-day-back" aria-hidden="true"><div className="tr-day-stand"><span className="tr-day-panel"/></div></div>
    <div className="tr-day-rail tr-day-front" aria-hidden="true"><div className="tr-day-stand">
      <span className="tr-day-surround"><svg viewBox="0 0 400 130" preserveAspectRatio="none"><path d={SHOULDERS}/></svg><i/><svg viewBox="0 0 400 130" preserveAspectRatio="none"><path d={SHOULDERS}/></svg></span>
      <Drapes className="tr-day-drapes" kind="fade-down-right" delay={300} duration={3000}/>
    </div></div></>;
}
function DayPage({id,ids,children}:{id:string;ids:string[];children:ReactNode}){
  const opens=opensDay(id,ids),closes=!DAY.includes(ids[ids.indexOf(id)+1]??'');
  return <div className={`tr-day${opens?' tr-day-opens':''}${closes?' tr-day-closes':''}`} data-tr-day={opens?'open':undefined}>{opens&&<DayFrame/>}{children}</div>;
}

/**
 * A sheaf of parchment held by a brass clip. The stage stands still while the page moves; at each step the front
 * sheet is drawn away to the side and the next chapter lies there (places are set by useTimelessMotion).
 */
function StorySheaf({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),chapters=config.loveStory;
  const turn=(event:MouseEvent<HTMLButtonElement>,index:number)=>{
    const track=event.currentTarget.closest<HTMLElement>('[data-tr-story]'),pane=track?.closest<HTMLElement>('[data-scroll-reader]');if(!track||!pane)return;
    const start=track.getBoundingClientRect().top-pane.getBoundingClientRect().top+pane.scrollTop,step=(track.offsetHeight-pane.clientHeight)/Math.max(1,chapters.length-1);
    pane.scrollTo({top:start+step*index,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  return <div className="tr-story-track" data-tr-story style={{'--n':chapters.length} as CSSProperties}><div className="tr-story-stage">
    <Script className="tr-story-title">{t.lovestory}</Script>
    {chapters.length>1&&<div className="tr-dots" role="group" aria-label={t.lovestory}>{chapters.map((chapter,index)=><button type="button" key={index} aria-label={`${t.chapter} ${roman(index)}: ${chapter.chapter}`} aria-current={index===0?'step':undefined} onClick={event=>turn(event,index)}/>)}</div>}
    <div className="tr-sheaf" {...aos('zoom-out',1600,500)}>
      <Ornament name="tr-clip" className="tr-sheaf-clip"/>
      <ol>{chapters.map((chapter,index)=><li className="tr-sheet" key={index} data-place={index===0?'front':'under'} style={{'--i':index,'--tilt':`${[0,2.6,-2.2,1.6][index%4]}deg`} as CSSProperties} aria-label={`${t.chapter} ${roman(index)}`}>
        <Ornament name="tr-parchment" className="tr-sheet-paper"/>
        <div className="tr-sheet-copy">
          {safeUrl(chapter.image,true)&&<span className="tr-sheet-photo"><Photo src={chapter.image} alt={chapter.chapter}/></span>}
          <h3 className="tr-script">{chapter.chapter}</h3>
          {chapter.year&&<p className="tr-story-year">{chapter.year}</p>}
          {chapter.description&&<p>{chapter.description}</p>}
        </div>
        <Ornament name="tr-wax-seal" className="tr-sheet-seal"/>
      </li>)}</ol>
    </div>
  </div></div>;
}

/** The salon wall: columns of three frames, a large one above or below a pair, walked past sideways. */
const WALL=['landscape','portrait','landscape'] as const;

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,animated=true,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,premium=c.entitlements.customStyle,gallery=config.gallery;
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="tr-sec tr-greeting">
    <div className="tr-quote-card" {...aos('fade-up',1400)}>
      <h2 className="tr-script">{c.greeting.heading}</h2>
      <p className="tr-prose">{c.greeting.text}</p>
      {couple.quote&&<blockquote>“{couple.quote}”</blockquote>}
    </div>
    {premium&&<><Ornament name="tr-painting-lake" className="tr-greeting-lake" motion={aos('fade-left',2500,700)}/><Ornament name="tr-painting-floral" className="tr-greeting-floral" motion={aos('zoom-in',2500,1300)}/></>}
  </div>;
  if(id==='couple')return <div className="tr-sec tr-couple"><Script>{t.couple}</Script><p className="tr-lede" {...aos('fade-up',1000)}>{t.coupleIntro}</p>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'bride':'groom';return <article className={`tr-person tr-person-${side}`} key={side}>
      <h3 className="tr-script tr-person-name" {...aos('write',2200)}>{person.fullName||person.name}</h3>
      <p className="tr-parents" {...aos('fade-up',1000)}>{person.parents}</p>
      {ig&&<a className="tr-ig" href={ig} target="_blank" rel="noopener noreferrer" {...aos('fade-up',1000)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}
      <div className="tr-person-stage">
        {premium&&<Ornament name="tr-satin-flow" className="tr-person-satin" motion={aos('fade-right',2800,1050)}/>}
        <GiltFrame src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={aos('zoom-out',1600)}/>
        {premium&&<><Ornament name="tr-roses-maroon" className="tr-person-roses" motion={aos('zoom-in',2500,1350)}/><Ornament name="floral-right" className="tr-person-peonies" motion={aos('zoom-in',2500,2100)}/></>}
      </div>
      {index===0&&<p className="tr-script tr-ampersand" aria-hidden="true" {...aos('zoom-in',1500)}>&amp;</p>}
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <div className="tr-savedate">
      {/* The valance hangs over the dark room before it, so the stage arrives as a curtain, not as a colour change. */}
      <div className="tr-stage-wall"/>
      {[ 'left','right' ].map(side=><Ornament key={side} name="tr-classical-pillar" className={`tr-stage-pillar tr-stage-pillar-${side}`} motion={aos('fade-right',2500,700)}/>)}
      <Ornament name="tr-valance" className="tr-stage-valance" motion={aos('fade-down',2500,200)}/>
      <Chandelier className="tr-stage-chandelier" kind="zoom-in-down" duration={2500} delay={1100}/>
      <div className="tr-stage-copy">
        <Script>{t.saveDate}</Script>
        <Countdown date={c.weddingDate} locale={locale}/>
        {calendarUrl(c.events.akad,couple)&&<a className="tr-button" href={calendarUrl(c.events.akad,couple)} target="_blank" rel="noopener noreferrer" {...aos('fade-up',1000,800)}>{t.calendar}</a>}
      </div>
      <Ornament name="tr-satin" className="tr-stage-satin" motion={aos('zoom-out',2500,900)}/>
      {['left','right'].map(side=><Ornament key={side} name="tr-urn" className={`tr-stage-urn tr-stage-urn-${side}`} motion={aos('fade-up',2500,1300)}/>)}
    </div>
    <DayPage id="akad" ids={sectionIds}><div className="tr-day-page tr-day-first">
      {premium&&<Chandelier className="tr-day-chandelier" delay={1600} duration={3000}/>}
      <Script className="tr-day-title">{t.weddingDay}</Script>
      <DateBox iso={c.events.akad.startISO||c.weddingDate} locale={locale}/>
      <EventBlock id="akad" config={c} locale={locale}/>
      {premium&&<Ornament name="tr-painting-floral" className="tr-day-floral" motion={aos('zoom-in',2200,900)}/>}
    </div></DayPage>
  </>;
  if(id==='resepsi'){
    const opens=opensDay(id,sectionIds);
    return <DayPage id="resepsi" ids={sectionIds}><div className={`tr-day-page${opens?' tr-day-first':''}`}>
      {opens&&<><Script className="tr-day-title">{t.weddingDay}</Script><DateBox iso={c.events.resepsi.startISO||c.weddingDate} locale={locale}/></>}
      <EventBlock id="resepsi" config={c} locale={locale}/>
      {premium&&!opens&&<Ornament name="tr-painting-lake" className="tr-day-lake" motion={aos('zoom-in',2200,700)}/>}
    </div></DayPage>;
  }
  if(id==='dresscode')return opensDay(id,sectionIds)?<DressCodeSection config={c} locale={locale}/>:<DayPage id="dresscode" ids={sectionIds}><DressCodeSection config={c} locale={locale} panel/></DayPage>;
  if(id==='gallery')return <div className="tr-sec tr-gallery"><Script>{t.gallery}</Script><PhotoLightbox photos={gallery} locale={locale} prefix="tr" showNavigation={false} renderGallery={({photos,openPhoto})=><div className="tr-wall" data-slide-interactive>
    {Array.from({length:Math.ceil(photos.length/3)},(_,column)=><div className="tr-wall-column" data-flip={column%2===1} data-count={Math.min(3,photos.length-column*3)} key={column}>{photos.slice(column*3,column*3+3).map((photo,offset)=>{const index=column*3+offset;return <button type="button" key={`${photo.src}-${index}`} data-photo={index} className={`tr-gallery-photo tr-wall-${offset}`} aria-label={`${locale==='en'?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)} {...aos('zoom-in',1400,Math.min(index,4)*220)}>
      <GiltFrame shape={WALL[offset]} src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback} motion={null}/>
    </button>;})}</div>)}
  </div>}/></div>;
  if(id==='video')return <div className="tr-sec tr-video"><Script>{t.video}</Script><div className="tr-footage" {...aos('zoom-in',1400)}><Film src={videoUrl} poster={c.gallery[0]?.src} locale={locale}/><p className="tr-footage-caption" {...aos('fade-up',1000)}>{t.footage}</p></div></div>;
  if(id==='lovestory')return <div className="tr-story"><StorySheaf config={c} locale={locale}/></div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={premium?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <><div className="tr-sec tr-gift"><Script>{t.gift}</Script>
    <p className="tr-lede" {...aos('fade-up',1000)}>{t.giftIntro}</p>
    <Ornament name="gift-envelope" className="tr-envelope" motion={aos('fade-up',1900,400)}/>
    {c.bankAccounts.length>0&&<div className="tr-ivory-card tr-accounts" {...aos('fade-up',1500,500)}>{c.bankAccounts.map((account,index)=><article className="tr-account" key={index}><h3>{account.bank}</h3><p className="tr-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}
      {mode==='catalog'&&<p className="tr-note">{t.demoGift}</p>}</div>}
  </div>
  {c.giftShipping&&<div className="tr-sec tr-shipping">
    <Drapes className="tr-shipping-drape" delay={500}/>
    {premium&&<Ornament name="tr-painting-floral" className="tr-shipping-floral" motion={aos('zoom-in',1900,900)}/>}
    <Script>{t.shipping}</Script>
    <div className="tr-letter" {...aos('zoom-out',1900,600)}><Ornament name="tr-parchment" className="tr-letter-paper"/><div className="tr-letter-copy"><p className="tr-letter-name">{c.giftShipping.recipient}</p><p className="tr-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="tr-letter-note">{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></div>
      {premium&&<Ornament name="floral-right" className="tr-letter-peonies" motion={aos('zoom-in-up',1900,1700)}/>}</div>
    <span className="tr-tear" aria-hidden="true"/>
  </div>}</>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <div className="tr-sec tr-inviting"><Script>{t.turut}</Script>{c.turutMengundang.map((person,index)=><div className="tr-family" {...aos('fade-up',1000,index*120)} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}</div>;
  if(id==='closing'){
    const photo=c.gallery[0];
    return <>
      <div className="tr-sec tr-thanks">
        {premium&&<><Ornament name="tr-painting-lake" className="tr-thanks-lake" motion={aos('zoom-in',3000,700)}/><Ornament name="tr-painting-floral" className="tr-thanks-floral" motion={aos('zoom-in',3000,1700)}/></>}
        <Script motion={aos('write',2400,900)}>{c.closing.heading}</Script>
        <p className="tr-prose" {...aos('fade-up',2000,1100)}>{c.closing.text}</p>
        <p className="tr-signoff" {...aos('fade-up',2000,1300)}><span>{locale==='en'?'With love,':'Dengan cinta,'}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
        <Ornament name="tr-red-carpet-stairs" className="tr-stairway" motion={aos('zoom-out-up',2500,700)}/>
      </div>
      <div className="tr-sec tr-footnote">
        <Monogram couple={couple} motion={aos('fade-down',1200,300)}/>
        <p className="tr-eyebrow" {...aos('fade-up',1200,100)}>{c.coverTitle||t.cover}</p>
        <div style={{'--word':longestWord(couple.bride.name,couple.groom.name)} as CSSProperties}><p className="tr-script tr-footnote-names" {...aos('write',2400,200)}>{couple.bride.name} &amp; {couple.groom.name}</p></div>
        {(couple.hashtag||c.closing.source)&&<p className="tr-hashtag" {...aos('fade-up',1200,300)}>{couple.hashtag||c.closing.source}</p>}
        <div className="tr-footnote-stage" data-has-photo={!!photo}>
          <Ornament name="tr-satin" className="tr-footnote-satin" motion={aos('zoom-out',2500,700)}/>
          {photo&&<MirrorPhoto src={photo.src} alt={photo.alt} fallback={fallback}/>}
          <Candles className="tr-footnote-candles" motion={aos('fade-right',2200,900)} smoke={premium}/>
          {premium&&<><Ornament name="tr-urn" className="tr-footnote-urn" motion={aos('zoom-in-up',2200,1900)}/><Ornament name="tr-roses-maroon" className="tr-footnote-roses" motion={aos('zoom-in',2200,2300)}/><Ornament name="tr-jewel-box" className="tr-footnote-jewels" motion={aos('fade-up-right',2500,1700)}/></>}
        </div>
      </div>
      <footer className="tr-brand" aria-label="Contoh Digital"><ContohLogo/></footer>
    </>;
  }
  return null;
}
