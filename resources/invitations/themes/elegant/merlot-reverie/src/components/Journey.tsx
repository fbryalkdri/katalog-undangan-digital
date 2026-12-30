import {createContext,useContext,useEffect,useState,type CSSProperties,type ReactNode} from 'react';
// @ts-expect-error The renderer build ships react-dom without type declarations.
import {createPortal} from 'react-dom';
import type {InvitationConfig,Locale,Person} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {pagesOf} from '../lib/journey';
import {asset,calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import {Ornament,Print,Station,nameSize,type Leaf} from './Stationery';
import CoverSection from './sections/CoverSection';

/** The standing stage once the camera runs. Without it every station simply follows the last one down the page. */
export const StageContext=createContext<{stage:HTMLElement|null;run:string[];camera:boolean;setStage:(node:HTMLElement|null)=>void}>({stage:null,run:[],camera:false,setStage:()=>{}});

const LEAVES:Record<string,Leaf[]>={
  quote:[['mr-wash-tall',-10,-6,50,0],['mr-bouquet-two',50,-10,62,98],['mr-spray-bronze',-10,74,32,200],['mr-sprig-gold',72,66,32,14]],
  greeting:[['mr-wash-wide',-20,6,140,8],['mr-spray-merlot',72,-10,32,-14],['mr-bouquet',-34,70,64,16],['mr-flecks',66,78,30,30]],
  bride:[['mr-wash-tall',62,-8,54,6],['mr-spray-blush',-9,-7,30,10],['mr-bouquet-two',58,73,60,-34],['mr-sprig-gold',-14,72,32,-20]],
  groom:[['mr-wash-wide',-26,72,136,-6],['mr-spray-merlot',74,-9,32,-10],['mr-bouquet',-40,71,64,4],['mr-flecks',-8,2,28,40]],
  date:[['mr-wash-corner',46,-14,78,0],['mr-spray-blush',-9,-7,28,12],['mr-bouquet-two',60,79,56,-40],['mr-spray-bronze',-14,76,30,200],['mr-flecks',30,88,28,20]],
  akad:[['mr-wash-wide',-16,76,136,4],['mr-sprig-gold',-10,-6,36,120],['mr-bouquet',56,72,62,-62],['mr-spray-merlot',80,-12,28,-6]],
  resepsi:[['mr-wash-tall',-12,-6,56,-4],['mr-bouquet-two',-32,72,62,10],['mr-spray-bronze',76,-4,30,-150],['mr-flecks',68,80,30,0]],
};

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="mr-countdown" data-mr-in="text" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index}><dd>{String(value).padStart(2,'0')}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
/** The date on a painted disc: weekday, day of the month, month and year. */
function Medallion({date,locale}:{date:string;locale:Locale}){
  const day=new Date(date),valid=!Number.isNaN(day.getTime()),part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{...options,timeZone:'Asia/Jakarta'}).format(day);
  return <div className="mr-medallion" data-mr-in="turn"><Ornament name="mr-medallion" eager/>{valid?<p><span>{part({weekday:'long'})}</span><b>{part({day:'numeric'})}</b><span>{part({month:'long',year:'numeric'})}</span></p>:<p><span>{formatDate(date,locale)}</span></p>}</div>;
}
function PersonStation({side,person,locale,premium}:{side:'bride'|'groom';person:Person;locale:Locale;premium:boolean}){
  const t=getCopy(locale),name=person.fullName||person.name,ig=instagramUrl(person.instagram);
  return <Station kind={side} leaves={LEAVES[side]!} premium={premium}>
    <div className="mr-person" style={nameSize(name)}>
      <figure data-mr-in="photo" data-tilt={side==='bride'?-3:2.5}><Print src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} priority/></figure>
      <div className="mr-person-words"><h2 className="mr-script" data-mr-in="text">{name}</h2>{person.parents&&<p data-mr-in="text">{person.parents}</p>}
        {ig&&<p data-mr-in="text"><a className="mr-ig" href={ig} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a></p>}</div>
    </div>
  </Station>;
}
function EventStation({id,config,locale,premium}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale;premium:boolean}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <Station kind={id} leaves={LEAVES[id]!} premium={premium}>
    <div className="mr-card mr-event" data-mr-in="card"><Ornament name="mr-clip" className="mr-clip mr-clip-side" eager/>
      <h2 className="mr-script">{event.title||t[id]}</h2>
      {event.date&&<p className="mr-event-date">{event.day?`${event.day}, `:''}{event.date}</p>}{event.time&&<p>{event.time}</p>}
      <div className="mr-event-place"><p className="mr-venue">{event.venue}</p>{event.address&&<p>{event.address}</p>}</div>
      <div className="mr-actions">{maps&&<a className="mr-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="mr-button mr-button-line" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
    </div>
  </Station>;
}

/** The stations of one section, in reading order. */
function stationsOf(id:string,config:InvitationConfig,locale:Locale):ReactNode[]{
  const t=getCopy(locale),{couple}=config,premium=config.entitlements.customStyle;
  if(id==='cover')return [<CoverSection key="cover" couple={couple} weddingDate={config.weddingDate} title={config.coverTitle} locale={locale} premium={premium}/>];
  if(id==='greeting'){
    const pages=pagesOf(config.greeting.text),lines=couple.quote?pagesOf(couple.quote,240):[];
    return [...(pages.length?pages:['']).map((page,index)=><Station key={`g${index}`} kind="greeting" leaves={LEAVES[index%2?'quote':'greeting']!} premium={premium}>
      {index===0&&config.greeting.heading&&<h2 className="mr-script" data-mr-in="text">{config.greeting.heading}</h2>}
      {page&&<div className="mr-card mr-letter" data-mr-in="card"><Ornament name="mr-clip" className="mr-clip" eager/><p>{page}</p></div>}
    </Station>),...lines.map((line,index)=><Station key={`q${index}`} kind="quote" leaves={LEAVES[index%2?'greeting':'quote']!} premium={premium}><blockquote className="mr-quote" data-mr-in="text">{line}</blockquote></Station>)];
  }
  if(id==='couple')return (['bride','groom'] as const).map(side=><PersonStation key={side} side={side} person={couple[side]} locale={locale} premium={premium}/>);
  if(id==='akad')return [<Station key="date" kind="date" leaves={LEAVES.date!} premium={premium}>
    <h2 className="mr-script" data-mr-in="text">{t.saveDate}</h2><Medallion date={config.weddingDate} locale={locale}/><Countdown date={config.weddingDate} locale={locale}/>
  </Station>,<EventStation key="akad" id="akad" config={config} locale={locale} premium={premium}/>];
  return [<EventStation key="resepsi" id="resepsi" config={config} locale={locale} premium={premium}/>];
}

/**
 * A section of the journey. While the camera runs it is only a stretch of scroll: its stations are drawn on the one
 * standing stage, which hangs from the first section and stands for the whole run.
 */
export default function JourneySection({id,config,locale}:{id:string;config:InvitationConfig;locale:Locale}){
  const {stage,run,camera,setStage}=useContext(StageContext),stations=stationsOf(id,config,locale);
  if(!camera||!run.includes(id))return <div className="mr-still">{stations}</div>;
  const total=run.reduce((sum,name)=>sum+(name===id?stations:stationsOf(name,config,locale)).length,0);
  return <>
    <div className="mr-leg" data-mr-leg={stations.length} style={{'--n':stations.length} as CSSProperties}/>
    {id===run[0]&&<div className="mr-track" style={{'--n':total} as CSSProperties}><div className="mr-stage" ref={setStage}>
      <div className="mr-world-paper" style={{backgroundImage:`url(${asset('mr-paper')})`}} aria-hidden="true"/>
      <Ornament name="mr-wash-wide" className="mr-veil" eager/>
      <Ornament name="mr-near-merlot" className="mr-near" eager/><Ornament name="mr-near-gold" className="mr-near" eager/>
    </div></div>}
    {stage&&createPortal(stations,stage)}
  </>;
}
