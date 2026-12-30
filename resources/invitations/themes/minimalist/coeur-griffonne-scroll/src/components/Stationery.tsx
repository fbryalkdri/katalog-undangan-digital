import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';

/**
 * Coeur Griffonné reveal grammar. The reference's softness (fade-up 40px on `ease`) plus four
 * signatures of a hand-made invitation:
 * - `write`: a script line is inked left to right, as if written while you watch;
 * - `stick`: a doodle is pressed onto the page like a sticker, overshooting and settling;
 * - `toss`: a photo or card is tossed onto the table from above, spinning a few degrees as it lands;
 * - `draw`: an inline SVG line (squiggle, dashed rail) is drawn along its length.
 * `reveal()` marks words and photos, `adorn()` the doodles around them; `at` pins an absolute delay
 * for staged scenes like the cover.
 */
export type Kind='rise'|'fall'|'left'|'right'|'zoom-in'|'fade'|'write'|'stick'|'toss'|'draw';
export type Motion={'data-cg-reveal':Kind;'data-cg-role'?:'ornament';'data-cg-at'?:number};
export const reveal=(kind:Kind='rise',at?:number):Motion=>at===undefined?{'data-cg-reveal':kind}:{'data-cg-reveal':kind,'data-cg-at':at};
export const adorn=(kind:Kind='stick',at?:number):Motion=>({...reveal(kind,at),'data-cg-role':'ornament'});

/**
 * Hand-drawn, replaceable slots (transparent WebP) with their intrinsic sizes. A new render with the
 * same name, a transparent background and similar proportions replaces one without code changes.
 */
export type Art='cg-frame-ribbon'|'cg-heart'|'cg-heart-couple'|'cg-bow'|'cg-couple-dance'|'cg-venue'|'cg-table'|'cg-bouquet'|'cg-glasses'|'cg-envelope'|'cg-candle'|'cg-hands'|'cg-vinyl'|'cg-tonearm'|'cg-bubble'|'cg-seal'|'cg-sparkles'|'cg-icon-rings'|'cg-icon-cloche'|'cg-icon-cake'|'cg-icon-music';
const sizes:Record<Art,[number,number]>={
  'cg-frame-ribbon':[1000,1362],'cg-heart':[1100,1005],'cg-heart-couple':[1100,1011],'cg-bow':[700,685],'cg-couple-dance':[900,992],'cg-venue':[1300,794],'cg-table':[1200,948],
  'cg-bouquet':[600,886],'cg-glasses':[700,737],'cg-envelope':[1100,733],'cg-candle':[360,922],'cg-hands':[1400,506],'cg-vinyl':[900,899],'cg-tonearm':[360,1269],
  'cg-bubble':[900,575],'cg-seal':[600,675],'cg-sparkles':[507,544],'cg-icon-rings':[300,234],'cg-icon-cloche':[300,288],'cg-icon-cake':[300,411],'cg-icon-music':[300,217],
};
export const artSize=(name:Art)=>sizes[name];

/**
 * One hand-drawn doodle. `boil` lets its ink lines tremble a little, the classic hand-drawn "line boil",
 * while its section is on screen and ambient motion is allowed.
 */
export function Doodle({name,className='',motion,eager=false,boil=false,style}:{name:Art;className?:string;motion?:Motion;eager?:boolean;boil?:boolean;style?:CSSProperties}){
  const [width,height]=sizes[name];
  return <span className={`cg-art ${boil?'cg-boil ':''}${className}`} aria-hidden="true" style={style} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}

export function Script({children,as:Tag='h2',className='',motion=reveal('write')}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`cg-script ${className}`} {...motion}>{children}</Tag>;
}

/** A loose ink squiggle drawn under a heading, as if underlined by hand. */
export const Squiggle=({className='',motion=adorn('draw')}:{className?:string;motion?:Motion})=><svg className={`cg-squiggle ${className}`} viewBox="0 0 220 18" fill="none" aria-hidden="true" {...motion}><path pathLength={1} d="M4 11c14-7 24 6 38-1s22-7 34 1 24 6 36-1 24-8 36 0 22 7 34 0 20-6 34-1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>;

/** The reference's second voice: Prata capitals, underlined with a hand-drawn squiggle. */
export function Heading({children,as:Tag='h2',className='',motion=reveal('rise'),underline=true}:{children:ReactNode;as?:'h2'|'h3';className?:string;motion?:Motion;underline?:boolean}){
  return <div className={`cg-heading-wrap ${className}`}><Tag className="cg-heading" {...motion}>{children}</Tag>{underline&&<Squiggle/>}</div>;
}

/** Small handwritten aside, such as the cover's speech bubble. */
export const Note=({children,className='',motion}:{children:ReactNode;className?:string;motion?:Motion})=><p className={`cg-note-hand ${className}`} {...motion}>{children}</p>;

const CONFETTI_COLORS=['#700909','#CB1B1B','#F5D0C7','#E9A79A','#A8323A'];
type Piece={id:number;style:CSSProperties;shape:'strip'|'dot'|'heart'};
let burstId=0;

/** Ask the confetti layer for a burst from a point of the screen (fractions of the viewport). */
export function burstConfetti(x=.5,y=.35,count=70){document.dispatchEvent(new CustomEvent('cg-confetti',{detail:{x,y,count}}));}

/**
 * The reference's celebratory confetti, as one fixed layer over the reader. A burst throws strips,
 * dots and tiny hearts in wine, poppy and blush up and out, then lets them flutter down. Bursts come
 * from `burstConfetti()`; nothing is drawn when motion is off or reduced.
 */
export function Confetti({enabled}:{enabled:boolean}){
  const [pieces,setPieces]=useState<Piece[]>([]),timers=useRef<number[]>([]);
  useEffect(()=>{
    if(!enabled)return;
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const burst=(event:Event)=>{
      if(media.matches)return;
      const {x=.5,y=.35,count=70}=(event as CustomEvent<{x?:number;y?:number;count?:number}>).detail??{};
      const batch:Piece[]=Array.from({length:Math.min(120,count)},(_,index)=>{
        const angle=-Math.PI/2+(Math.random()-.5)*Math.PI*1.25,speed=160+Math.random()*260,shape=index%7===0?'heart':index%3===0?'dot':'strip';
        return {id:++burstId,shape,style:{left:`${x*100}%`,top:`${y*100}%`,'--cg-dx':`${Math.cos(angle)*speed}px`,'--cg-up':`${Math.sin(angle)*speed}px`,'--cg-fall':`${380+Math.random()*420}px`,
          '--cg-spin':`${(Math.random()-.5)*1080}deg`,'--cg-time':`${2.2+Math.random()*1.6}s`,'--cg-color':CONFETTI_COLORS[index%CONFETTI_COLORS.length]} as CSSProperties};
      });
      setPieces(current=>[...current,...batch]);
      const ids=new Set(batch.map(piece=>piece.id));
      timers.current.push(window.setTimeout(()=>setPieces(current=>current.filter(piece=>!ids.has(piece.id))),4200));
    };
    document.addEventListener('cg-confetti',burst);
    return()=>{document.removeEventListener('cg-confetti',burst);timers.current.forEach(clearTimeout);timers.current=[];};
  },[enabled]);
  return <div className="cg-confetti" aria-hidden="true">{pieces.map(piece=><i key={piece.id} data-shape={piece.shape} style={piece.style}/>)}</div>;
}

/** Line icons of the gift and attire cards, drawn with the same wobbly hand as the doodles. */
export const Icon=({name}:{name:'copy'|'instagram'|'arrow-left'|'arrow-right'|'plus'|'minus'|'play'|'pause'|'calendar'})=><svg className="cg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{{
  copy:<><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></>,
  instagram:<><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></>,
  'arrow-left':<path d="M15 5l-7 7 7 7"/>,'arrow-right':<path d="M9 5l7 7-7 7"/>,
  plus:<path d="M12 5v14M5 12h14"/>,minus:<path d="M5 12h14"/>,
  play:<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>,pause:<><path d="M8 5v14M16 5v14" strokeWidth="3"/></>,
  calendar:<><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></>,
}[name]}</svg>;
