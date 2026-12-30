import type {CSSProperties,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * Ivory Swan Garden reveal grammar. `reveal()` marks copy, `adorn()` the porcelain ornaments around
 * it; one card opens as one (see useStoryMotion): copy rises first, ornaments settle in after it.
 * rise/fall/left/right travel 28px, zoom starts at 60%, settle starts slightly large like a camera
 * easing back. `at` pins an absolute delay for staged scenes.
 */
export type Kind='rise'|'fall'|'left'|'right'|'zoom'|'settle'|'fade'|'from-top-left'|'from-top-right'|'from-bottom-left'|'from-bottom-right';
export type Motion={'data-isg-reveal':Kind;'data-isg-role'?:'ornament';'data-isg-at'?:number};
export const reveal=(kind:Kind='rise',at?:number):Motion=>at===undefined?{'data-isg-reveal':kind}:{'data-isg-reveal':kind,'data-isg-at':at};
export const adorn=(kind:Kind='zoom',at?:number):Motion=>({...reveal(kind,at),'data-isg-role':'ornament'});

/**
 * Painted, replaceable slots (WebP) with their intrinsic sizes; every slot is trimmed to its object so
 * CSS percentages place the object itself. Replace any of them with a new render of the same name and
 * aspect, on a transparent background (the backdrop and paper texture are opaque).
 */
export type Art='isg-garden-backdrop'|'isg-paper-pearl'|'isg-envelope-liner'|'isg-wax-seal'|'isg-lace-card'|'isg-bouquet'|'isg-sprig'|'isg-oval-frame'
  |'isg-calendar-plaque'|'isg-cartouche'|'isg-swans'|'isg-flower-cluster'|'isg-butterfly'|'isg-petal'|'isg-colonnade-front'
  |'isg-rose-spray'|'isg-ribbon-bow'|'isg-pearl-garland'|'isg-butterfly-pearl'|'isg-sparkle';
const sizes:Record<Art,[number,number]>={
  'isg-garden-backdrop':[1080,1890],'isg-paper-pearl':[512,512],'isg-envelope-liner':[512,512],'isg-wax-seal':[360,365],'isg-lace-card':[820,1039],
  'isg-bouquet':[900,415],'isg-sprig':[320,1044],'isg-oval-frame':[720,914],'isg-calendar-plaque':[960,745],'isg-cartouche':[960,660],
  'isg-swans':[900,459],'isg-flower-cluster':[900,599],'isg-butterfly':[240,183],'isg-petal':[96,91],'isg-colonnade-front':[1200,333],
  'isg-rose-spray':[700,1004],'isg-ribbon-bow':[480,458],'isg-pearl-garland':[1100,243],'isg-butterfly-pearl':[260,211],'isg-sparkle':[200,204],
};
export const artSize=(name:Art)=>sizes[name];

export function Ornament({name,className='',motion,eager=false,style}:{name:Art;className?:string;motion?:Motion;eager?:boolean;style?:CSSProperties}){
  const [width,height]=sizes[name];
  return <span className={`isg-art ${className}`} aria-hidden="true" style={style} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
/**
 * A stem or cluster that sways ±2° about `origin` once revealed, 5–8s and alternating, like flowers
 * in a light garden breeze. `beat` staggers neighbours so two stems never move in step.
 */
export function Plant({name,className='',motion,beat=0,origin='50% 100%',eager=false,mirror=false}:{name:Art;className?:string;motion?:Motion;beat?:number;origin?:string;eager?:boolean;mirror?:boolean}){
  const [width,height]=sizes[name];
  return <span className={`isg-art isg-sway ${className}`} data-mirror={mirror||undefined} aria-hidden="true" style={{'--isg-beat':`${beat*-.9}s`,'--isg-sway-time':`${5+(beat%4)}s`,...pivot(origin,mirror)} as CSSProperties} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
/**
 * `origin` is where the stem roots on screen. A mirrored image flips (scale -1 1) about that same
 * transform-origin, which would throw it a whole width sideways; so the pivot moves to the matching
 * point of the unflipped image and `--isg-flip` translates the flip back into the stem's own box.
 */
function pivot(origin:string,mirror:boolean):Record<string,string>{
  if(!mirror)return {'--isg-origin':origin};
  const [x='50%',...rest]=origin.split(' '),screen=x.endsWith('%')?parseFloat(x):50;
  return {'--isg-origin':[`${100-screen}%`,...rest].join(' '),'--isg-flip':`${2*screen-100}%`};
}
/** An ivory butterfly that drifts in on a lazy curve once revealed, then hovers and keeps beating its wings. */
export function Butterfly({className='',motion,eager=false,kind='isg-butterfly'}:{className?:string;motion?:Motion;eager?:boolean;kind?:'isg-butterfly'|'isg-butterfly-pearl'}){
  const [width,height]=sizes[kind];
  return <span className={`isg-art isg-butterfly ${className}`} aria-hidden="true" {...motion}><i><img src={asset(kind)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></i></span>;
}
export function Script({children,as:Tag='h2',className='',motion=reveal('rise')}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`isg-script ${className}`} {...motion}>{children}</Tag>;
}
/** Small capitals over a hairline, the stationery's printed label ("THE WEDDING OF"). */
export function Caps({children,className='',motion=reveal('rise')}:{children:ReactNode;className?:string;motion?:Motion}){
  return <p className={`isg-caps ${className}`} {...motion}>{children}</p>;
}

/**
 * A photograph behind the carved baroque oval: the picture is clipped to the frame's window and the
 * porcelain frame lies over it. Without a usable photo the window shows the initial instead.
 */
export function OvalPortrait({src,alt,fallback,priority=false,className='',motion}:{src?:string;alt:string;fallback:string;priority?:boolean;className?:string;motion?:Motion}){
  return <figure className={`isg-oval-portrait ${className}`} {...motion}>
    <span className="isg-oval-window"><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></span>
    <img className="isg-oval-frame" src={asset('isg-oval-frame')} width={sizes['isg-oval-frame'][0]} height={sizes['isg-oval-frame'][1]} alt="" aria-hidden="true" loading={priority?'eager':'lazy'} decoding="async"/>
  </figure>;
}

/** A plain ivory sheet edged with a double hairline and four lace corners, for long copy and forms. */
export function PaperCard({children,className='',motion,as:Tag='div'}:{children:ReactNode;className?:string;motion?:Motion;as?:'div'|'article'|'section'}){
  return <Tag className={`isg-paper ${className}`} {...motion}>{children}</Tag>;
}

/** Falling rose petals over the page (Warisan ambient); twelve particles, compositor-only motion. */
export function Petals(){
  return <div className="isg-petals" aria-hidden="true">{Array.from({length:12},(_,index)=><span key={index} style={{left:`${(index*31+7)%96}%`,'--fall':`${14+(index*5)%9}s`,'--delay':`${-index*2.3}s`,'--size':`${14+(index*7)%14}px`,'--drift':index%2?'-46px':'52px'} as CSSProperties}><img src={asset('isg-petal')} width={96} height={91} alt="" loading="lazy" decoding="async"/></span>)}</div>;
}

/** Line icons for the agenda and attire cards. */
export const Icon=({name}:{name:'rings'|'glasses'|'suit'|'gown'})=><svg className="isg-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{{
  rings:<><circle cx="25" cy="38" r="14"/><circle cx="39" cy="38" r="14"/><path d="M35 16l4-6 4 6-4 4z"/></>,
  glasses:<><path d="M14 10h14l-2 14a5 5 0 01-10 0z"/><path d="M21 29v20M15 50h12"/><path d="M36 14l13-4 3 13a5 5 0 01-9.6 2.6z"/><path d="M47 30l5 18M45 49l11-3"/><path d="M30 6l2-4M33 8l4-2"/></>,
  suit:<><path d="M22 10l10 10 10-10 10 6-4 40H16l-4-40z"/><path d="M32 20v36M26 12l6 14 6-14M28 34h0M28 42h0"/></>,
  gown:<><path d="M26 8c0 6 2 10 6 10s6-4 6-10M26 18l-4 14 10 4 10-4-4-14"/><path d="M22 32L12 58h40L42 32"/></>,
}[name]}</svg>;
