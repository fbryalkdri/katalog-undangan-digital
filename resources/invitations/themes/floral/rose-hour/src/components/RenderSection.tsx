import {useEffect,useState,type CSSProperties} from 'react';
import ContohLogo from '../../../../../_shared/components/ContohLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Film} from './Media';
import {Backdrop,Door,Ornament,Script,Seam,Watch,longestWord,reveal,type Art} from './Stationery';
import CoverSection,{QUOTE_LINE} from './sections/CoverSection';
import CoupleSection from './sections/CoupleSection';
import GallerySection from './sections/GallerySection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="rh-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index} {...reveal('rise',1100,index*130)}><dd>{String(value).padStart(2,'0')}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="rh-button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="rh-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
/** Each ceremony under its own pocket watch, set to the hour it begins. */
function EventBlock({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className="rh-event">
    <Watch time={event.time} className="rh-event-watch" motion={reveal('drop',1500)}/>
    <h3 className="rh-script" {...reveal('write',1800,250)}>{event.title||t[id]}</h3>
    <div {...reveal('rise',1100,300)}>{event.date&&<p className="rh-event-date">{event.day?`${event.day}, `:''}{event.date}</p>}{event.time&&<p className="rh-event-time">{event.time}</p>}</div>
    <div {...reveal('rise',1100,420)}><p className="rh-venue">{event.venue}</p>{event.address&&<p className="rh-address">{event.address}</p>}</div>
    <div className="rh-actions" {...reveal('rise',1100,540)}>{maps&&<a className="rh-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="rh-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
  </article>;
}

/** Things that fall past on the way down: [art, left %, top %, width %, drop (vh over the pass), turn (deg)]. */
const FALLING:[Art,number,number,number,number,number][]=[
  ['rh-petal',10,8,13,70,150],['rh-teacup',56,14,30,46,-34],['rh-watch-face',10,38,27,30,26],['rh-petal',78,52,16,96,-190],['rh-petal',20,78,11,88,210]];
function Falling({premium}:{premium:boolean}){
  return <div className="rh-fall" data-rh-scrub aria-hidden="true">{FALLING.filter(([name])=>premium||name==='rh-petal').map(([name,left,top,width,drop,turn],index)=><Ornament key={index} name={name} className="rh-falling" style={{left:`${left}%`,top:`${top}%`,width:`${width}%`,'--drop':`${drop}dvh`,'--turn':`${turn}deg`} as CSSProperties}/>)}</div>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,premium=c.entitlements.customStyle;
  const fallback=couple.bride.name.slice(0,1),word={'--word':longestWord(couple.bride.name,couple.groom.name),'--line':Array.from(`${couple.bride.name} & ${couple.groom.name}`).length} as CSSProperties;
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} locale={locale} photos={c.gallery} premium={premium}/>;
  if(id==='greeting')return <div className="rh-sec rh-greeting"><Backdrop art="sky"/>
    <Ornament name="rh-branch" className="rh-branch" motion={reveal('right',1800,150)}/>
    <Script>{c.greeting.heading}</Script>
    <p className="rh-prose" {...reveal('rise',1200,250)}>{c.greeting.text}</p>
    {couple.quote&&couple.quote.length>QUOTE_LINE&&<blockquote className="rh-verse" {...reveal('rise',1200,350)}>{couple.quote}</blockquote>}
  </div>;
  if(id==='lovestory')return <div className="rh-sec rh-tale"><Backdrop art="sky"/>
    <Script>{t.lovestory}</Script>
    <ol>{c.loveStory.map((chapter,index)=><li key={index} data-side={index%2?'right':'left'}>{index===Math.min(1,c.loveStory.length-1)&&<Ornament name="rh-climber" className="rh-climber" motion={reveal('fade',2000,200)}/>}
      <div className="rh-card" {...reveal('flip',1700,150)}>
        <div className="rh-card-face"><span className="rh-card-photo"><Photo src={chapter.image} alt={chapter.chapter} fallback={String(index+1)}/></span>{chapter.year&&<b>{chapter.year}</b>}</div>
        <span className="rh-card-back"/>
      </div>
      <div className="rh-chapter" {...reveal('rise',1100,650)}><h3>{chapter.chapter}</h3><p>{chapter.description}</p></div>
    </li>)}</ol>
  </div>;
  if(id==='couple')return <CoupleSection couple={couple} locale={locale} premium={premium}/>;
  if(id==='akad')return <>
    <div className="rh-sec rh-drop"><Backdrop art="sky"/><Seam/><Falling premium={premium}/>
      <div className="rh-savedate"><div className="rh-date-ring"><Ornament name="rh-wreath" className="rh-wreath" motion={reveal('pop',1800)}/><Script>{t.saveDate}</Script><p className="rh-savedate-date" {...reveal('rise',1100,200)}>{formatDate(c.weddingDate,locale)}</p></div><Countdown date={c.weddingDate} locale={locale}/></div>
    </div>
    <div className="rh-sec rh-day"><Backdrop art="garden-soft"/><EventBlock id="akad" config={c} locale={locale}/></div>
  </>;
  if(id==='resepsi')return <div className="rh-sec rh-day rh-day-second"><Backdrop art="garden-soft"/><EventBlock id="resepsi" config={c} locale={locale}/><Ornament name="rh-pavilion" className="rh-pavilion" motion={reveal('fade',2000,200)}/></div>;
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='gallery')return <GallerySection photos={config.gallery} locale={locale}/>;
  if(id==='video')return <div className="rh-sec rh-video"><Backdrop art="garden-soft"/>
    <Script>{t.video}</Script><p className="rh-lede" {...reveal('rise',1100,200)}>{t.footage}</p>
    <div className="rh-footage" {...reveal('pop',1500,200)}><div className="rh-footage-window"><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></div><Ornament name="rh-corner" className="rh-footage-corner"/></div>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={premium?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="rh-sec rh-gift"><Backdrop art="garden-soft"/><Ornament name="rh-gift" className="rh-focal rh-gift-box" motion={reveal('rise',1500)}/><Script>{t.gift}</Script>
    <p className="rh-lede" {...reveal('rise',1100,200)}>{t.giftIntro}</p>
    <div className="rh-presents">{c.bankAccounts.map((account,index)=><article className="rh-present" key={index} {...reveal('rise',1200,index*120)}><h3>{account.bank}</h3><p className="rh-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}
      {c.giftShipping&&<article className="rh-present" {...reveal('rise',1200,120)}><h3>{t.shipping}</h3><p><strong>{c.giftShipping.recipient}</strong></p><p className="rh-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="rh-note">{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}</div>
    {mode==='catalog'&&<p className="rh-note rh-gift-note">{t.demoGift}</p>}
  </div>;
  if(id==='turut')return <div className="rh-sec rh-inviting"><Backdrop art="sky"/><Ornament name="rh-doves" className="rh-focal rh-doves" motion={reveal('fade',1800)}/><Script>{t.turut}</Script>{c.turutMengundang.map((person,index)=><div className="rh-family" {...reveal('rise',1100,index*110)} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}</div>;
  if(id==='closing'){
    const photo=c.gallery[0];
    return <div className="rh-sec rh-closing"><Backdrop art="garden-soft"/><Seam/>
      <Script>{c.closing.heading}</Script>
      <p className="rh-prose" {...reveal('rise',1200,200)}>{c.closing.text}</p>
      {photo&&<Door photos={[{src:photo.src,alt:photo.alt||`${couple.bride.name} & ${couple.groom.name}`}]} fallback={fallback} className="rh-closing-door" motion={reveal('pop',1700,200)}/>}
      <p className="rh-signoff" {...reveal('rise',1100)}>{locale==='en'?'With love,':'Dengan cinta,'}</p>
      <div style={word}><p className="rh-script rh-closing-names" {...reveal('write',2200,150)}>{couple.bride.name} &amp; {couple.groom.name}</p></div>
      {(couple.hashtag||c.closing.source)&&<p className="rh-hashtag" {...reveal('rise',1100,200)}>{couple.hashtag||c.closing.source}</p>}
      <Ornament name="rh-rosebed" className="rh-rosebed" motion={reveal('rise',1500)}/>
      <footer className="rh-brand" aria-label="Contoh Digital"><ContohLogo/></footer>
    </div>;
  }
  return null;
}
