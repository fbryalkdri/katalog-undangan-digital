import type {CSSProperties,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * Wisteria Glasshouse reveal grammar. `reveal()` marks copy, `adorn()` the painted flowers around
 * it; one card opens as one (see useStoryMotion): copy rises first, ornaments settle in after it.
 * rise/fall/left/right travel 28px, zoom starts at 60%, settle starts slightly large like a camera
 * easing back. `at` pins an absolute delay for staged scenes.
 */
export type Kind='rise'|'fall'|'left'|'right'|'zoom'|'settle'|'fade'|'from-top-left'|'from-top-right'|'from-bottom-left'|'from-bottom-right';
export type Motion={'data-wg-reveal':Kind;'data-wg-role'?:'ornament';'data-wg-at'?:number};
export const reveal=(kind:Kind='rise',at?:number):Motion=>at===undefined?{'data-wg-reveal':kind}:{'data-wg-reveal':kind,'data-wg-at':at};
export const adorn=(kind:Kind='zoom',at?:number):Motion=>({...reveal(kind,at),'data-wg-role':'ornament'});

/**
 * Painted, replaceable slots (WebP) with their intrinsic sizes; every slot is trimmed to its object so
 * CSS percentages place the object itself. Replace any of them with a new render of the same name and
 * aspect, on a transparent background (the backdrop and paper texture are opaque).
 */
export type Art='wg-garden'|'wg-arch'|'wg-conservatory'|'wg-drapes'|'wg-wisteria'|'wg-urn-flowers'|'wg-flowerbed'|'wg-butterfly'
  |'wg-arch-frame'|'wg-wisteria-sprig'|'wg-hydrangea-cluster'|'wg-petal'|'wg-paper'|'wg-garden-arch-card';
const sizes:Record<Art,[number,number]>={
  'wg-garden':[1080,1890],'wg-arch':[1080,1890],'wg-conservatory':[1080,1890],'wg-drapes':[1400,714],'wg-wisteria':[1400,790],'wg-urn-flowers':[560,837],
  'wg-flowerbed':[1400,374],'wg-butterfly':[220,233],'wg-arch-frame':[720,1064],'wg-wisteria-sprig':[300,565],'wg-hydrangea-cluster':[900,330],
  'wg-petal':[96,84],'wg-paper':[512,512],'wg-garden-arch-card':[820,1046],
};
export const artSize=(name:Art)=>sizes[name];

export function Ornament({name,className='',motion,eager=false,style}:{name:Art;className?:string;motion?:Motion;eager?:boolean;style?:CSSProperties}){
  const [width,height]=sizes[name];
  return <span className={`wg-art ${className}`} aria-hidden="true" style={style} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
/**
 * A stem or cluster that sways ±2° about `origin` once revealed, 5–8s and alternating, like flowers
 * in a light garden breeze. `beat` staggers neighbours so two stems never move in step.
 */
export function Plant({name,className='',motion,beat=0,origin='50% 100%',eager=false,mirror=false}:{name:Art;className?:string;motion?:Motion;beat?:number;origin?:string;eager?:boolean;mirror?:boolean}){
  const [width,height]=sizes[name];
  return <span className={`wg-art wg-sway ${className}`} data-mirror={mirror||undefined} aria-hidden="true" style={{'--wg-beat':`${beat*-.9}s`,'--wg-sway-time':`${5+(beat%4)}s`,...pivot(origin,mirror)} as CSSProperties} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
/**
 * `origin` is where the stem roots on screen. A mirrored image flips (scale -1 1) about that same
 * transform-origin, which would throw it a whole width sideways; so the pivot moves to the matching
 * point of the unflipped image and `--wg-flip` translates the flip back into the stem's own box.
 */
function pivot(origin:string,mirror:boolean):Record<string,string>{
  if(!mirror)return {'--wg-origin':origin};
  const [x='50%',...rest]=origin.split(' '),screen=x.endsWith('%')?parseFloat(x):50;
  return {'--wg-origin':[`${100-screen}%`,...rest].join(' '),'--wg-flip':`${2*screen-100}%`};
}
/** An ivory butterfly that drifts in on a lazy curve once revealed, then hovers and keeps beating its wings. */
export function Butterfly({className='',motion,eager=false}:{className?:string;motion?:Motion;eager?:boolean}){
  const [width,height]=sizes['wg-butterfly'];
  return <span className={`wg-art wg-butterfly ${className}`} aria-hidden="true" {...motion}><i><img src={asset('wg-butterfly')} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></i></span>;
}
export function Script({children,as:Tag='h2',className='',motion=reveal('rise')}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`wg-script ${className}`} {...motion}>{children}</Tag>;
}
/** Small capitals, the stationery's printed label ("THE WEDDING OF"). */
export function Caps({children,className='',motion=reveal('rise')}:{children:ReactNode;className?:string;motion?:Motion}){
  return <p className={`wg-caps ${className}`} {...motion}>{children}</p>;
}

/**
 * A photograph behind the arched ivory window: the picture is clipped to the window's arch and the painted
 * frame with its wisteria garland lies over it. Without a usable photo the window shows the initial instead.
 */
export function ArchPortrait({src,alt,fallback,priority=false,className='',motion}:{src?:string;alt:string;fallback:string;priority?:boolean;className?:string;motion?:Motion}){
  return <figure className={`wg-arch-portrait ${className}`} {...motion}>
    <span className="wg-arch-window"><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></span>
    <img className="wg-arch-frame" src={asset('wg-arch-frame')} width={sizes['wg-arch-frame'][0]} height={sizes['wg-arch-frame'][1]} alt="" aria-hidden="true" loading={priority?'eager':'lazy'} decoding="async"/>
  </figure>;
}

/** A plain ivory sheet edged with a double hairline and four lace corners, for long copy and forms. */
export function PaperCard({children,className='',motion,as:Tag='div'}:{children:ReactNode;className?:string;motion?:Motion;as?:'div'|'article'|'section'}){
  return <Tag className={`wg-paper ${className}`} {...motion}>{children}</Tag>;
}

/** Falling rose petals over the page (Warisan ambient); twelve particles, compositor-only motion. */
export function Petals(){
  return <div className="wg-petals" aria-hidden="true">{Array.from({length:12},(_,index)=><span key={index} style={{left:`${(index*31+7)%96}%`,'--fall':`${14+(index*5)%9}s`,'--delay':`${-index*2.3}s`,'--size':`${14+(index*7)%14}px`,'--drift':index%2?'-46px':'52px'} as CSSProperties}><img src={asset('wg-petal')} width={96} height={91} alt="" loading="lazy" decoding="async"/></span>)}</div>;
}

/** Line icons for the agenda and attire cards. */
export const Icon=({name}:{name:'rings'|'glasses'|'suit'|'gown'})=><svg className="wg-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{{
  rings:<><circle cx="25" cy="38" r="14"/><circle cx="39" cy="38" r="14"/><path d="M35 16l4-6 4 6-4 4z"/></>,
  glasses:<><path d="M14 10h14l-2 14a5 5 0 01-10 0z"/><path d="M21 29v20M15 50h12"/><path d="M36 14l13-4 3 13a5 5 0 01-9.6 2.6z"/><path d="M47 30l5 18M45 49l11-3"/><path d="M30 6l2-4M33 8l4-2"/></>,
  suit:<><path d="M22 10l10 10 10-10 10 6-4 40H16l-4-40z"/><path d="M32 20v36M26 12l6 14 6-14M28 34h0M28 42h0"/></>,
  gown:<><path d="M26 8c0 6 2 10 6 10s6-4 6-10M26 18l-4 14 10 4 10-4-4-14"/><path d="M22 32L12 58h40L42 32"/></>,
}[name]}</svg>;
