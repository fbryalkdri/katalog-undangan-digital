import {createContext,useContext,useEffect,useState,type CSSProperties,type ReactNode} from 'react';
// @ts-expect-error The renderer build ships react-dom without type declarations.
import {createPortal} from 'react-dom';
import type {InvitationConfig,Locale,Person} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {pagesOf} from '../lib/journey';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import {Panel,Print,Station,nameSize} from './Stationery';
import World from './World';
import CoverSection from './sections/CoverSection';

/** The standing stage once the camera runs. Without it every station simply follows the last one down the page. */
export const StageContext=createContext<{stage:HTMLElement|null;run:string[];camera:boolean;setStage:(node:HTMLElement|null)=>void}>({stage:null,run:[],camera:false,setStage:()=>{}});

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="bs-countdown" data-bs-in="text" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index}><dd>{String(value).padStart(2,'0')}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function PersonStation({side,person,locale}:{side:'bride'|'groom';person:Person;locale:Locale}){
  const t=getCopy(locale),name=person.fullName||person.name,ig=instagramUrl(person.instagram);
  return <Station kind={side} shade>
    <figure className="bs-portrait" data-bs-in="photo"><Print src={person.photo} alt={`${t.photo} ${person.name}`} fallback={Array.from(person.name.trim())[0]??''} priority/></figure>
    <h2 className="bs-title" style={nameSize(name)} data-bs-in="text">{name}</h2>{person.parents&&<p data-bs-in="text">{person.parents}</p>}
    {ig&&<p data-bs-in="text"><a className="bs-ig" href={ig} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a></p>}
  </Station>;
}
function EventStation({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <Station kind={id} shade><Panel className="bs-event">
    <h2 className="bs-title">{event.title||t[id]}</h2>
    {event.date&&<p className="bs-event-date">{event.day?`${event.day}, `:''}{event.date}</p>}{event.time&&<p>{event.time}</p>}
    <div className="bs-event-place"><p className="bs-venue">{event.venue}</p>{event.address&&<p>{event.address}</p>}</div>
    <div className="bs-actions">{maps&&<a className="bs-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="bs-button bs-button-line" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
  </Panel></Station>;
}
/** The day, over the pelaminan. */
function DateStation({date,locale}:{date:string;locale:Locale}){
  const day=new Date(date),valid=!Number.isNaN(day.getTime()),part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{...options,timeZone:'Asia/Jakarta'}).format(day);
  return <Station kind="date" shade><h2 className="bs-title" data-bs-in="text">{getCopy(locale).saveDate}</h2>
    <p className="bs-day" data-bs-in="text">{valid?<><span>{part({weekday:'long'})}</span><b>{part({day:'numeric'})}</b><span>{part({month:'long',year:'numeric'})}</span></>:<span>{formatDate(date,locale)}</span>}</p>
    <Countdown date={date} locale={locale}/></Station>;
}

/** The stops of one section, in reading order. */
function stationsOf(id:string,config:InvitationConfig,locale:Locale):ReactNode[]{
  const {couple}=config;
  if(id==='cover')return [<CoverSection key="cover" couple={couple} weddingDate={config.weddingDate} title={config.coverTitle} locale={locale}/>];
  if(id==='greeting'){
    const pages=pagesOf(config.greeting.text,230),lines=couple.quote?pagesOf(couple.quote,230):[];
    return [...(pages.length?pages:['']).map((page,index)=><Station key={`g${index}`} kind="greeting" shade>
      {index===0&&config.greeting.heading&&<h2 className="bs-title" data-bs-in="text">{config.greeting.heading}</h2>}{page&&<p className="bs-letter" data-bs-in="text">{page}</p>}
    </Station>),...lines.map((line,index)=><Station key={`q${index}`} kind="quote" shade><blockquote className="bs-quote" data-bs-in="text">{line}</blockquote></Station>)];
  }
  if(id==='couple')return (['bride','groom'] as const).map(side=><PersonStation key={side} side={side} person={couple[side]} locale={locale}/>);
  if(id==='akad')return [<DateStation key="date" date={config.weddingDate} locale={locale}/>,<EventStation key="akad" id="akad" config={config} locale={locale}/>];
  return [<EventStation key="resepsi" id="resepsi" config={config} locale={locale}/>];
}

/**
 * A section of the journey. While the camera runs it is only a stretch of scroll: its stations are drawn on the one
 * standing stage, which hangs from the first section and stands for the whole run.
 */
export default function JourneySection({id,config,locale}:{id:string;config:InvitationConfig;locale:Locale}){
  const {stage,run,camera,setStage}=useContext(StageContext),stations=stationsOf(id,config,locale);
  if(!camera||!run.includes(id))return <div className="bs-still">{stations}</div>;
  const total=run.reduce((sum,name)=>sum+(name===id?stations:stationsOf(name,config,locale)).length,0);
  return <>
    <div className="bs-leg" data-bs-leg={stations.length} style={{'--n':stations.length} as CSSProperties}/>
    {id===run[0]&&<div className="bs-track" style={{'--n':total} as CSSProperties}><div className="bs-stage" ref={setStage}>
      <World/>
    </div></div>}
    {stage&&createPortal(stations,stage)}
  </>;
}
