import {useEffect,useState} from 'react';
import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,weddingMonth} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Dove,Ornament,Plant,graphemes} from '../Stationery';

/**
 * The cover in two acts. Act one belongs to the opening scene (Blade + opening.css): the picture is assembled piece by
 * piece — clouds from both sides, the garden, the trees, the house zooming in, fence, pillars and gate leaves one by
 * one from the sides, the peonies, the doves — and then the words. This stage starts on that finished picture and
 * plays act two when the guest opens the invitation:
 *
 *  0.2s  the two gate leaves swing open on their hinges (3D)                     (0.2–3.6s)
 *  1.3s  the push-in: fence, pillars and gate rush past the edges, the trees part,
 *        the garden comes nearer and the house grows                             (1.3–6.5s)
 *
 * The names and the date never leave the sky, so nothing is announced twice. The timeline lives in CSS
 * (`data-pm-play`); reduced motion or "no animation" simply shows the final frame.
 * Once the camera rests, this stage dissolves onto the same picture behind it (Painting `manor`), whose water runs and
 * whose leaves stir.
 */
export const STAGE_TIMELINE={intro:0,gate:200,push:1300,settled:6500} as const;

type Play='idle'|'play'|'done';

/**
 * The wedding month, built row by row; each row uncovered from its top edge; the day is marked by a
 * painted heart that slowly blushes in after the last row.
 * Readers get the date as one label.
 */
export function SkyCalendar({iso,locale,timeZone,className=''}:{iso:string;locale:Locale;timeZone?:string;className?:string}){
  const month=weddingMonth(iso,locale,timeZone);
  if(!month)return null;
  const rows=month.days.length/7;
  return <div className={`pm-calendar ${className}`} role="group" aria-label={formatDate(iso,locale)} data-pm-reveal="fade" data-pm-at={300} data-pm-hold={(rows+1)*430+900} style={{'--pm-rows':rows} as CSSProperties}>
    <ol className="pm-calendar-grid" aria-hidden="true">
      {month.weekdays.map((day,index)=><li key={`w-${index}`} className="pm-calendar-weekday" style={{'--row':0} as CSSProperties}>{day.slice(0,1)}</li>)}
      {month.days.map((day,index)=><li key={index} data-selected={day?.selected||undefined} style={{'--row':Math.floor(index/7)+1} as CSSProperties}>
        {day?.selected&&<Ornament name="pm-heart" className="pm-calendar-heart"/>}<span>{day?.number??''}</span>
      </li>)}
    </ol>
  </div>;
}

/**
 * Puts the stage's doves exactly where the opening scene's doves are, so the dissolve between the two never doubles a
 * bird. The opening lives in the page around this renderer's frame; without one the doves simply keep their own time.
 */
function followDoves(){
  const flights=(root:Document,selector:string)=>[...root.querySelectorAll(selector)].flatMap(dove=>dove.getAnimations({subtree:true}));
  try{
    const leading=flights(window.parent.document,'.pmo-stage-dove'),following=flights(document,'.pm-stage-dove');
    if(leading.length===following.length)following.forEach((animation,index)=>{animation.currentTime=leading[index].currentTime;});
  }catch{/* A frame on another origin has no opening to follow. */}
}

/** The size (cqw) at which a script name fits its line; the opening scene uses the same formula. */
export const nameSize=(...names:string[])=>Math.min(16,...names.map(name=>Math.round(840/(.55+.42*graphemes(name).length))/10));

export default function CoverSection({couple,weddingDate,locale='id',timeZone='Asia/Jakarta',animated=true}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string;timeZone?:string;animated?:boolean}){
  const t=getCopy(locale),[play,setPlay]=useState<Play>('idle'),day=new Date(weddingDate),date=Number.isNaN(day.getTime())?formatDate(weddingDate,locale):`${new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{weekday:'long',timeZone}).format(day)}, ${formatDate(weddingDate,locale)}`;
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
    followDoves();
    const id=setTimeout(()=>setPlay('done'),STAGE_TIMELINE.settled+200);
    return()=>clearTimeout(id);
  },[play]);
  return <div className="pm-cover" data-pm-play={play}>
    <div className="pm-stage">
      <Ornament name="pm-sky-clear" className="pm-layer pm-layer-sky" eager/>
      <div className="pm-composition">
        <Ornament name="pm-cloud-left" className="pm-stage-cloud pm-stage-cloud-left" eager/>
        <Ornament name="pm-cloud-left" className="pm-stage-cloud pm-stage-cloud-right" eager/>
        <Ornament name="pm-cloud-small" className="pm-stage-cloud pm-stage-cloud-small" eager/>
        <Ornament name="pm-manor" className="pm-stage-manor" eager/>
        <Ornament name="pm-garden" className="pm-stage-garden" eager/>
        <Plant name="pm-tree" className="pm-stage-tree pm-stage-tree-left" eager beat={1}/>
        <Plant name="pm-tree" className="pm-stage-tree pm-stage-tree-right" eager beat={3}/>
        <Ornament name="pm-fountain" className="pm-stage-fountain" eager/>
        {/* The camera's nearest plane: fence, pillars and two iron leaves on their hinges. */}
        <div className="pm-gate">
          <Ornament name="pm-fence" className="pm-gate-fence pm-gate-fence-left" eager/>
          <Ornament name="pm-fence" className="pm-gate-fence pm-gate-fence-right" eager/>
          <span className="pm-gate-leaf pm-gate-leaf-left"><Ornament name="pm-gate-leaf" eager/></span>
          <span className="pm-gate-leaf pm-gate-leaf-right"><Ornament name="pm-gate-leaf" eager/></span>
          <Ornament name="pm-gate-pillar" className="pm-gate-pillar pm-gate-pillar-left" eager/>
          <Ornament name="pm-gate-pillar" className="pm-gate-pillar pm-gate-pillar-right" eager/>
        </div>
        <Plant name="pm-peony-border" className="pm-stage-border" eager beat={2}/>
        <Plant name="pm-peony-cluster" className="pm-stage-cluster pm-stage-cluster-left" eager beat={1}/>
        <Plant name="pm-peony-cluster" className="pm-stage-cluster pm-stage-cluster-right" eager beat={2}/>
        <Dove className="pm-stage-dove pm-stage-dove-1"/>
        <Dove className="pm-stage-dove pm-stage-dove-2"/>
        <Dove className="pm-stage-dove pm-stage-dove-3"/>
        <div className="pm-stage-copy">
          <p className="pm-stage-invite">{t.inviteYou}</p>
          <p className="pm-stage-title">{t.weddingOf}</p>
          <h1 className="pm-stage-names" aria-label={`${couple.bride.name} & ${couple.groom.name}`}>
            <svg className="pm-names" aria-hidden="true" style={{'--size':`${nameSize(couple.bride.name,couple.groom.name)}cqw`} as CSSProperties}>
              <text x="45%" y=".8em">{couple.bride.name}</text><text className="pm-names-amp" x="50%" y="2.42em">&amp;</text><text x="55%" y="2.02em">{couple.groom.name}</text>
            </svg>
          </h1>
          <p className="pm-stage-date">{date}</p>
        </div>
      </div>
    </div>
    <button type="button" className="pm-scroll-cue" data-pm-next tabIndex={play==='done'?0:-1}>{t.scroll}</button>
  </div>;
}
