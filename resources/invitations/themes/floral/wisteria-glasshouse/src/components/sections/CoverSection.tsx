import {useEffect,useState} from 'react';
import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,weddingMonth} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Butterfly,Ornament,Plant} from '../Stationery';

/**
 * The cover is one painted stage filmed as a slow dolly back, the way the reference is shot: the camera
 * starts in the garden and retreats through two architectural frames, then the conservatory dresses itself.
 *
 *  0.0s  the garden by the fountain; the invitation lines fade away         (0–0.9s)
 *  0.4s  the camera pulls back through the stone arch: it closes in from beyond the edges (0.4–3.6s)
 *  1.6s  and back again through the glass conservatory                     (1.6–4.8s)
 *  3.8s  silk drapes settle across the top                                  (3.8–5.4s)
 *  4.1s  the wisteria unrolls downwards, back curtain then front curtain    (4.1s, 4.5s)
 *  4.3s  the flower border and the two urns grow up from the floor          (4.3s, 4.6s, 4.8s)
 *  5.0s  pink butterflies fly in and then keep hovering                     (5.0s, 5.7s)
 *  6.0s  "The Wedding of", then each letter of the names sharpens out of a blur (6.3s on, 55ms apart)
 *  9.0s  the date; the stage then rests with the wisteria swaying          (settled at 9.4s)
 *
 * Every layer is a full-bleed painting; the camera is the layers' own scale, so the nearer frames
 * travel further than the garden behind them (parallax). The timeline lives in CSS (`data-wg-play`), so
 * reduced motion or "no animation" simply shows the final frame.
 */
export const STAGE_TIMELINE={intro:0,arch:400,hall:1600,drapes:3800,wisteria:4100,flowers:4300,butterflies:5000,title:6000,names:6300,date:9000,settled:9400} as const;
/** Gap between two letters of the names as they sharpen in (ms). */
export const LETTER_STEP=55;

type Play='idle'|'play'|'done';

/** The month of the wedding on the arched garden card, the day ringed by a hand-drawn heart. */
export function GardenCalendar({iso,locale,timeZone,className=''}:{iso:string;locale:Locale;timeZone?:string;className?:string}){
  const month=weddingMonth(iso,locale,timeZone);
  if(!month)return null;
  const date=new Date(iso),stamp=new Intl.DateTimeFormat('en-CA',{timeZone:timeZone||'Asia/Jakarta',year:'numeric',month:'numeric',day:'numeric'}).format(date).replaceAll('-',' / ');
  return <div className={`wg-calendar ${className}`} role="group" aria-label={formatDate(iso,locale)}>
    <p className="wg-calendar-month">{month.month.split(' ')[0]}</p>
    <ol className="wg-calendar-grid" aria-hidden="true">
      {month.weekdays.map(day=><li key={`w-${day}`} className="wg-calendar-weekday">{day}</li>)}
      {month.days.map((day,index)=><li key={index} data-selected={day?.selected||undefined}>{day?.number??''}{day?.selected&&<svg className="wg-calendar-heart" viewBox="0 0 40 36" aria-hidden="true"><path pathLength={1} d="M20 33C9 25 3 19 3 11.5 3 6.5 7 3 11.5 3c3.6 0 6.4 2 8.5 5.4C22.1 5 24.9 3 28.5 3 33 3 37 6.5 37 11.5 37 19 31 25 20 33z"/></svg>}</li>)}
    </ol>
    <p className="wg-calendar-stamp">{stamp}</p>
  </div>;
}


/** Splits text into user-perceived characters (accents and emoji stay whole); falls back to code points. */
export function graphemes(text:string):string[]{
  const Segmenter=(Intl as unknown as {Segmenter?:new(locale?:string,options?:{granularity:'grapheme'})=>{segment:(input:string)=>Iterable<{segment:string}>}}).Segmenter;
  return Segmenter?[...new Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(part=>part.segment):Array.from(text);
}
/** A name set letter by letter so each glyph can sharpen out of its own blur; the heading carries the readable name. */
function Letters({text,start}:{text:string;start:number}){
  return <span className="wg-letters">{graphemes(text).map((letter,index)=><span key={index} aria-hidden="true" className="wg-letter" style={{'--at':`${start+index*LETTER_STEP}ms`} as CSSProperties}>{letter===' '?'\u00A0':letter}</span>)}</span>;
}

export default function CoverSection({couple,weddingDate,guest,locale='id',timeZone,animated=true}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string;timeZone?:string;animated?:boolean}){
  const t=getCopy(locale),[play,setPlay]=useState<Play>('idle');
  useEffect(()=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!animated||reduced){setPlay('done');return;}
    const root=document.documentElement;
    const start=()=>{if(root.dataset.contohOpening!=='closed')setPlay(current=>current==='idle'?'play':current);};
    start();
    const watch=new MutationObserver(start);watch.observe(root,{attributes:true,attributeFilter:['data-contoh-opening']});
    return()=>watch.disconnect();
  },[animated]);
  useEffect(()=>{
    if(play!=='play')return;
    const id=setTimeout(()=>setPlay('done'),STAGE_TIMELINE.settled+200);
    return()=>clearTimeout(id);
  },[play]);
  const brideLength=graphemes(couple.bride.name).length,ampAt=STAGE_TIMELINE.names+(brideLength+1)*LETTER_STEP,groomStart=ampAt+LETTER_STEP;
  return <div className="wg-cover" data-wg-play={play}>
    <div className="wg-stage">
      <Ornament name="wg-garden" className="wg-layer wg-layer-garden" eager/>
      <Ornament name="wg-arch" className="wg-layer wg-layer-arch" eager/>
      <Ornament name="wg-conservatory" className="wg-layer wg-layer-hall" eager/>
      <div className="wg-composition">
        <Plant name="wg-urn-flowers" className="wg-stage-urn wg-stage-urn-left" eager origin="50% 100%" beat={1}/>
        <Plant name="wg-urn-flowers" className="wg-stage-urn wg-stage-urn-right" eager origin="50% 100%" mirror beat={3}/>
        {/* The first frame, shared with the opening scene: a frosted glass pane with an arched top over the
            garden, wisteria at its shoulders and hydrangeas at its sill. It clears as the camera starts. */}
        <div className="wg-stage-copy">
          <Plant name="wg-wisteria-sprig" className="wg-pane-sprig wg-pane-sprig-left" eager origin="50% 0%"/>
          <Plant name="wg-wisteria-sprig" className="wg-pane-sprig wg-pane-sprig-right" eager origin="50% 0%" mirror beat={2}/>
          <Ornament name="wg-butterfly" className="wg-pane-butterfly" eager/>
          <p className="wg-caps">{t.inviteYou}</p>
          <p className="wg-caps wg-caps-large">{t.weddingOf}</p>
          <span className="wg-pane-flourish" aria-hidden="true"><i/></span>
          <p className="wg-script wg-stage-names"><span>{couple.bride.name}</span><span className="wg-amp">&amp;</span><span>{couple.groom.name}</span></p>
          <span className="wg-pane-flourish" aria-hidden="true"><i/></span>
          <p className="wg-pane-date">{formatDate(weddingDate,locale)}</p>
          {guest&&<p className="wg-pane-guest"><small>{t.for}</small>{guest}</p>}
          <Plant name="wg-hydrangea-cluster" className="wg-pane-cluster" eager origin="50% 100%" beat={1}/>
        </div>
        <div className="wg-stage-title">
          <p className="wg-stage-caption">{t.weddingOf}</p>
          <h1 className="wg-script wg-stage-couple" aria-label={`${couple.bride.name} & ${couple.groom.name}`}>
            <Letters text={couple.bride.name} start={STAGE_TIMELINE.names}/>
            <span className="wg-letter wg-amp" aria-hidden="true" style={{'--at':`${ampAt}ms`} as CSSProperties}>&amp;</span>
            <Letters text={couple.groom.name} start={groomStart}/>
          </h1>
          <p className="wg-stage-date">{formatDate(weddingDate,locale)}</p>
        </div>
      </div>
      <Ornament name="wg-flowerbed" className="wg-layer-bed" eager/>
      <Ornament name="wg-drapes" className="wg-layer-drapes" eager/>
      <Plant name="wg-wisteria" className="wg-layer-wisteria wg-layer-wisteria-back" eager origin="50% 0%" mirror beat={2}/>
      <Plant name="wg-wisteria" className="wg-layer-wisteria wg-layer-wisteria-front" eager origin="50% 0%"/>
      <Butterfly className="wg-stage-butterfly wg-stage-butterfly-one" eager/>
      <Butterfly className="wg-stage-butterfly wg-stage-butterfly-two" eager/>
    </div>
    <p className="wg-scroll-cue" aria-hidden="true">{t.scroll}<span/></p>
  </div>;
}
