import type {CSSProperties,ReactNode} from 'react';
import type {InvitationConfig} from '../lib/config-types';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * The reference reveals everything with AOS: each element names its own entrance, duration and delay
 * (zoom-out frames, zoom-in titles, fade-up copy, ornaments drifting in from their side 1–3s later).
 * `aos()` keeps that grammar; the shared section observer flips `data-tr-state` when it scrolls in.
 */
/** One addition to the AOS set: `write` inks a script title from left to right. */
export type Aos='write'|'fade'|'fade-up'|'fade-down'|'fade-left'|'fade-right'|'fade-down-left'|'fade-down-right'|'fade-up-left'|'fade-up-right'|'zoom-in'|'zoom-out'|'zoom-in-up'|'zoom-in-down'|'zoom-in-left'|'zoom-in-right'|'zoom-out-up';
export type Motion={'data-tr-reveal':Aos;style:CSSProperties};
export function aos(kind:Aos,duration=1000,delay=0):Motion{
  return {'data-tr-reveal':kind,style:{'--tr-dur':`${duration}ms`,'--tr-delay':`${delay}ms`} as CSSProperties};
}

type Art='hero-arch'|'tr-mirror'|'tr-frame-portrait'|'tr-frame-landscape'|'tr-painting-floral'|'tr-painting-lake'|'tr-velvet-drape'|'tr-chandelier'|'tr-valance'|'tr-classical-pillar'|'tr-satin'|'tr-satin-flow'|'tr-candelabra'
  |'tr-roses-maroon'|'floral-right'|'tr-urn'|'tr-jewel-box'|'tr-cartouche'|'tr-ribbon'|'tr-hourglass'|'tr-parchment'|'tr-clip'|'tr-wax-seal'|'gift-envelope'|'tr-red-carpet-stairs';
/* sizes:begin (written by build-assets.mjs) */
const sizes:Record<Art,[number,number]>={"hero-arch":[900,1386],"tr-mirror":[900,1419],"tr-frame-portrait":[800,1083],"tr-frame-landscape":[1000,713],"tr-painting-floral":[420,534],"tr-painting-lake":[420,476],"tr-velvet-drape":[620,1240],"tr-chandelier":[700,780],"tr-valance":[1300,732],"tr-classical-pillar":[240,1077],"tr-satin":[1200,382],"tr-satin-flow":[900,291],"tr-candelabra":[560,761],"tr-roses-maroon":[560,639],"floral-right":[480,459],"tr-urn":[520,936],"tr-jewel-box":[520,529],"tr-cartouche":[800,259],"tr-ribbon":[220,352],"tr-hourglass":[160,320],"tr-parchment":[900,1259],"tr-clip":[260,266],"tr-wax-seal":[260,263],"gift-envelope":[700,488],"tr-red-carpet-stairs":[1300,803]};
/* sizes:end */

/** Decorative artwork; never announced to assistive technology. Placement lives on the span so sway can own the image. */
export function Ornament({name,className='',eager=false,motion}:{name:Art;className?:string;eager?:boolean;motion?:Motion}){
  const [width,height]=sizes[name];
  return <span className={`tr-art tr-art-${name} ${className}`} aria-hidden="true" {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false}/></span>;
}

/** Calligraphic title, the reference's swash script headings: inked from left to right. */
export function Script({children,as:Tag='h2',className='',motion=aos('write',2200)}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`tr-script ${className}`} {...motion}>{children}</Tag>;
}

/** The longest word of the couple's names, for `--word`: script is sized so that no single name is broken in two. */
export function longestWord(...names:string[]){return Math.max(1,...names.join(' ').split(/\s+/).map(word=>Array.from(word).length));}

/** Burgundy curtains swept back to both sides. The right one is the left mirrored, so its entrance is named for the left. */
export function Drapes({className='',delay=600,eager=false,duration=3000,kind='fade-down-right'}:{className?:string;delay?:number;eager?:boolean;duration?:number;kind?:Aos}){
  return <div className={`tr-drapes ${className}`} aria-hidden="true">
    <Ornament name="tr-velvet-drape" className="tr-drape tr-drape-left" eager={eager} motion={aos(kind,duration,delay)}/>
    <Ornament name="tr-velvet-drape" className="tr-drape tr-drape-right" eager={eager} motion={aos(kind,duration,delay)}/>
  </div>;
}
/** A slender brass chandelier; it swings from its chain like the reference's `goyang`. */
export function Chandelier({className='',delay=2600,eager=false,kind='zoom-in-down',duration=3000}:{className?:string;delay?:number;eager?:boolean;kind?:Aos;duration?:number}){
  return <Ornament name="tr-chandelier" className={`tr-chandelier tr-sway-top ${className}`} eager={eager} motion={aos(kind,duration,delay)}/>;
}
/** Brass candlesticks beside old books; the flames breathe and one thread of smoke rises. */
export function Candles({className='',motion=aos('zoom-in-up',2500,1950),smoke=false,eager=false}:{className?:string;motion?:Motion;smoke?:boolean;eager?:boolean}){
  const [width,height]=sizes['tr-candelabra'];
  return <span className={`tr-candles ${className}`} aria-hidden="true" {...motion}><img src={asset('tr-candelabra')} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false}/>{[1,2,3].map(flame=><i key={flame} className={`tr-flame tr-flame-${flame}`}/>)}{smoke&&<span className="tr-smoke"><i/><i/><i/></span>}</span>;
}

/** Photo seated in the carved arch on its plinth. */
export function ArchPhoto({src,alt,fallback,priority=false,className='',motion=aos('zoom-in-up',1900,500)}:{src?:string;alt:string;fallback:string;priority?:boolean;className?:string;motion?:Motion}){
  return <figure className={`tr-arch ${className}`} {...motion}><span className="tr-arch-window"><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></span><Ornament name="hero-arch" className="tr-arch-frame" eager={priority}/></figure>;
}
/** Photo in the rococo wall mirror of the farewell. */
export function MirrorPhoto({src,alt,fallback,motion=aos('zoom-out',2000)}:{src?:string;alt:string;fallback:string;motion?:Motion}){
  return <figure className="tr-mirror" {...motion}><span className="tr-mirror-window"><Photo src={src} alt={alt} fallback={fallback}/></span><Ornament name="tr-mirror" className="tr-mirror-frame"/></figure>;
}
/** Plain carved gallery frame, portrait or landscape. */
export function GiltFrame({src,alt,fallback,shape='portrait',className='',motion=aos('zoom-out',1000),children}:{src?:string;alt:string;fallback:string;shape?:'portrait'|'landscape';className?:string;motion?:Motion|null;children?:ReactNode}){
  return <figure className={`tr-gilt tr-gilt-${shape} ${className}`} {...(motion??{})}><span className="tr-gilt-window">{children??<Photo src={src} alt={alt} fallback={fallback}/>}</span><Ornament name={shape==='portrait'?'tr-frame-portrait':'tr-frame-landscape'} className="tr-gilt-frame"/></figure>;
}
/** Interlaced initials, like the reference's cover monogram. */
export function Monogram({couple,motion=aos('fade-down',2400,1800)}:{couple:InvitationConfig['couple'];motion?:Motion}){
  return <p className="tr-monogram" aria-hidden="true" {...motion}><span>{couple.bride.name.slice(0,1)}</span><span>{couple.groom.name.slice(0,1)}</span></p>;
}
/** Hairline symbols over each ceremony: two rings, two glasses. */
export function EventMark({id}:{id:'akad'|'resepsi'}){
  return <svg className="tr-event-mark" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...aos('zoom-in',1400,300)}>
    {id==='akad'?<><circle cx="18" cy="29" r="12"/><circle cx="31" cy="29" r="12"/><path d="M27 14l4-5 4 5-4 4zM27 14h8"/></>:<><path d="M9 15l10-3 3 12a6.5 6.5 0 0 1-12 3zM17 30l3 11M14 43l11-3M39 15l-10-3-3 12a6.5 6.5 0 0 0 12 3zM31 30l-3 11M34 43l-9-3M10 20l11-3M38 20l-11-3M24 4v4M17 5l2 4M31 5l-2 4"/></>}
  </svg>;
}

/** Specks of dust turning in the candlelight, drawn in CSS so they cost no image requests. */
export function Dust(){
  return <div className="tr-dust" aria-hidden="true">{Array.from({length:12},(_,index)=><i key={index} style={{left:`${(index*31+9)%97}%`,'--tr-fall':`${19+(index*5)%13}s`,'--tr-fall-delay':`${-index*3.1}s`,'--tr-speck':`${2+(index*3)%3}px`} as CSSProperties}/>)}</div>;
}
