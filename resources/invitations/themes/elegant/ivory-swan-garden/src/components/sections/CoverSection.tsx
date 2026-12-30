import {useEffect,useRef,useState} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import type {CSSProperties} from 'react';
import {asset,formatDate,safeUrl,weddingMonth} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Butterfly,Ornament,OvalPortrait,Plant} from '../Stationery';

/**
 * The cover is one painted stage (a 702 × 1300 composition) seen through a camera, the way the
 * reference film is shot: nothing cuts, the camera travels.
 *
 *  0.0s  the seal lifts off and fades           (0.2–0.7s)
 *  0.5s  the flap swings open on its top edge   (0.5–1.3s), tucking behind the card at 90°
 *  1.2s  the lace card slides up out of the envelope (1.2–2.6s); the bouquet settles at its foot (2.4s)
 *  2.6s  the camera pushes in on the card       (2.6–5.6s, 1 → 1.14)
 *  5.8s  it swoops down-right to the photograph (5.8–7.0s, → 1.7×); the oval frame grows in (6.1s)
 *  7.0s  a butterfly crosses the frame          (7.0–10.6s)
 *  8.4s  the camera sinks to the calendar plaque, which rises in (8.4s); the heart rings the day (10.2s)
 * 11.4s  it pans left to the cartouche and the swans, both gliding in from the left (11.4s, 11.7s)
 * 13.8s  it pulls back to the whole composition (13.8–15.6s), which stays as the cover.
 *
 * Every move eases in and out like a keyframed camera; no bounce. The timeline lives in CSS
 * (`data-isg-play`), so reduced motion or "no animation" simply shows the final frame.
 */
/** Catch-lights where ornaments land: composition %, start (ms, inside the film) and size (% of width). */
export const GLINTS=[{x:80,y:16,at:3300,size:12},{x:12,y:13,at:4300,size:9},{x:72,y:49.5,at:7500,size:12},{x:50,y:67,at:8300,size:8},
  {x:92,y:71,at:10200,size:10},{x:84,y:79,at:11500,size:9},{x:10,y:62,at:13500,size:11},{x:30,y:76,at:14100,size:8}] as const;
export const STAGE_TIMELINE={sealOff:200,flapOpen:600,cardRise:1500,bouquet:2900,pushIn:2600,photo:6600,butterfly:7400,calendar:9300,heart:11000,swans:12500,pullBack:15000,settled:17400} as const;

type Play='idle'|'play'|'done';

/** The month of the wedding on the lace plaque, the day ringed by a hand-drawn heart. */
export function GardenCalendar({iso,locale,timeZone,className=''}:{iso:string;locale:Locale;timeZone?:string;className?:string}){
  const month=weddingMonth(iso,locale,timeZone);
  if(!month)return null;
  const date=new Date(iso),stamp=new Intl.DateTimeFormat('en-CA',{timeZone:timeZone||'Asia/Jakarta',year:'numeric',month:'numeric',day:'numeric'}).format(date).replaceAll('-',' / ');
  return <div className={`isg-calendar ${className}`} role="group" aria-label={formatDate(iso,locale)}>
    <p className="isg-calendar-month">{month.month.split(' ')[0]}</p>
    <ol className="isg-calendar-grid" aria-hidden="true">
      {month.weekdays.map(day=><li key={`w-${day}`} className="isg-calendar-weekday">{day}</li>)}
      {month.days.map((day,index)=><li key={index} data-selected={day?.selected||undefined}>{day?.number??''}{day?.selected&&<svg className="isg-calendar-heart" viewBox="0 0 40 36" aria-hidden="true"><path pathLength={1} d="M20 33C9 25 3 19 3 11.5 3 6.5 7 3 11.5 3c3.6 0 6.4 2 8.5 5.4C22.1 5 24.9 3 28.5 3 33 3 37 6.5 37 11.5 37 19 31 25 20 33z"/></svg>}</li>)}
    </ol>
    <p className="isg-calendar-stamp">{stamp}</p>
  </div>;
}


export default function CoverSection({couple,weddingDate,locale='id',heroSrc,timeZone,animated=true}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string;timeZone?:string;animated?:boolean}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true),stage=useRef<HTMLDivElement>(null),[play,setPlay]=useState<Play>('idle');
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
  return <div className="isg-cover" data-isg-play={play}>
    <div className="isg-stage" ref={stage}>
      <div className="isg-camera">
        <Ornament name="isg-garden-backdrop" className="isg-stage-backdrop" eager/>
        <div className="isg-composition" style={{'--isg-paper':`url(${asset('isg-paper-pearl')})`,'--isg-liner':`url(${asset('isg-envelope-liner')})`} as CSSProperties}>
          <div className="isg-stage-copy">
            <p className="isg-caps">{t.inviteYou}</p>
            <p className="isg-caps isg-caps-large">{t.weddingOf}</p>
            <h1 className="isg-script isg-stage-names"><span>{couple.bride.name}</span><span className="isg-amp">&amp;</span><span>{couple.groom.name}</span></h1>
          </div>
          {/* The envelope is drawn in CSS over the rendered pearl paper so back, front pocket and flap
              always meet exactly; the flap is a real 3D hinge that tucks behind the card at 90°. */}
          <Plant name="isg-rose-spray" className="isg-stage-spray-left" eager origin="8% 6%"/>
          <Plant name="isg-rose-spray" className="isg-stage-spray-right" eager origin="8% 6%" mirror beat={3}/>
          <span className="isg-env isg-env-back" aria-hidden="true"/>
          <span className="isg-env isg-env-flap" aria-hidden="true"/>
          <Plant name="isg-sprig" className="isg-stage-sprig" eager origin="60% 100%"/>
          <div className="isg-card-slot">
            <div className="isg-stage-card">
              <Ornament name="isg-lace-card" className="isg-stage-lace" eager/>
              <div className="isg-stage-card-copy">
                <p className="isg-caps">{t.weddingOf}</p>
                <p className="isg-script isg-card-names"><span>{couple.bride.name}</span><span className="isg-amp">&amp;</span><span>{couple.groom.name}</span></p>
                <p className="isg-card-date">{formatDate(weddingDate,locale)}</p>
              </div>
              <Ornament name="isg-bouquet" className="isg-stage-bouquet" eager/>
            </div>
          </div>
          <span className="isg-env isg-env-front" aria-hidden="true"/>
          <Ornament name="isg-wax-seal" className="isg-stage-seal" eager/>
          <Plant name="isg-flower-cluster" className="isg-stage-cluster" eager beat={2}/>
          <OvalPortrait className="isg-stage-photo" src={hero} alt={`${couple.bride.name} & ${couple.groom.name}`} fallback={couple.bride.name.slice(0,1)} priority/>
          <Ornament name="isg-ribbon-bow" className="isg-stage-bow" eager/>
          <div className="isg-stage-cartouche">
            <Ornament name="isg-cartouche" eager/>
            <p className="isg-script isg-motto"><span>{t.mottoOne}</span><span>{t.mottoTwo}</span></p>
          </div>
          <Ornament name="isg-swans" className="isg-stage-swans" eager/>
          <div className="isg-stage-plaque">
            <Ornament name="isg-calendar-plaque" eager/>
            <GardenCalendar iso={weddingDate} locale={locale} timeZone={timeZone}/>
          </div>
          <Ornament name="isg-pearl-garland" className="isg-stage-garland" eager/>
          <Butterfly className="isg-stage-butterfly" eager/>
          <Butterfly className="isg-stage-butterfly-pearl" kind="isg-butterfly-pearl" eager/>
          {GLINTS.map(({x,y,at,size},index)=><Ornament key={index} name="isg-sparkle" className="isg-glint" style={{left:`${x}%`,top:`${y}%`,'--at':`${at}ms`,'--size':`${size}%`} as CSSProperties}/>)}
        </div>
      </div>
    </div>
    <p className="isg-scroll-cue" aria-hidden="true">{t.scroll}<span/></p>
  </div>;
}
