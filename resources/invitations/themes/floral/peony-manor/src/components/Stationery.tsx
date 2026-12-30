import {useEffect,useRef,type CSSProperties,type ReactNode} from 'react';
import {stir,type Breeze} from '../lib/breeze';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * Peony Manor reveal grammar. `reveal()` marks copy, `adorn()` the painted scenery around it; one card opens
 * as one (see useStoryMotion): copy first, scenery after it. Two kinds belong to this theme's film language:
 * `type` sets a line letter by letter as if typed, `write` draws a script line from left to right like ink.
 * `at` pins an absolute delay for staged scenes.
 */
export type Kind='rise'|'fall'|'left'|'right'|'zoom'|'settle'|'fade'|'type'|'write'|'from-bottom-left'|'from-bottom-right'|'sink'|'from-left'|'from-right'|'grow';
export type Motion={'data-pm-reveal':Kind;'data-pm-role'?:'ornament';'data-pm-at'?:number};
export const reveal=(kind:Kind='rise',at?:number):Motion=>at===undefined?{'data-pm-reveal':kind}:{'data-pm-reveal':kind,'data-pm-at':at};
export const adorn=(kind:Kind='zoom',at?:number):Motion=>({...reveal(kind,at),'data-pm-role':'ornament'});

/**
 * Painted, replaceable slots (WebP) with their intrinsic sizes. Scenery slots (sky, manor, park) keep their full
 * canvas so they can cover a screen; every other slot is trimmed to its object so CSS percentages place the object
 * itself. Replace any of them with a new render of the same name and aspect.
 */
export type Art='pm-sky-clear'|'pm-cloud-left'|'pm-cloud-small'|'pm-garden'|'pm-fence'|'pm-fountain'|'pm-fountain-dry'|'pm-treeline'|'pm-dove-flight'
  |'pm-butterfly-glow'|'pm-manor'|'pm-park'|'pm-gate-leaf'|'pm-gate-pillar'|'pm-tree'|'pm-peony-border'|'pm-peony-cluster'
  |'pm-photo-frame'|'pm-mist'|'pm-petal'|'pm-heart'|'pm-paper'|'pm-card'
  |'pm-garland'|'pm-swan'|'pm-peony-stem'|'pm-delphinium'|'pm-video-frame'|'pm-envelope';
const sizes:Record<Art,[number,number]>={
  'pm-sky-clear':[1080,1890],'pm-cloud-left':[900,475],'pm-cloud-small':[700,125],'pm-garden':[1400,617],'pm-fence':[800,552],
  'pm-fountain':[900,591],'pm-treeline':[1400,669],'pm-dove-flight':[2112,330],'pm-butterfly-glow':[200,231],
  'pm-manor':[1000,1308],'pm-park':[1000,1166],'pm-gate-leaf':[700,1273],'pm-gate-pillar':[360,890],'pm-tree':[700,1041],
  'pm-peony-border':[1600,582],'pm-peony-cluster':[900,891],'pm-photo-frame':[800,1194],'pm-mist':[1600,748],
  'pm-petal':[96,93],'pm-heart':[300,268],'pm-paper':[512,512],'pm-card':[820,1234],'pm-video-frame':[1100,800],'pm-envelope':[800,780],'pm-delphinium':[460,927],'pm-peony-stem':[620,930],'pm-swan':[420,261],'pm-garland':[900,672],'pm-fountain-dry':[900,591],
};
export const artSize=(name:Art)=>sizes[name];

export function Ornament({name,className='',motion,eager=false,style}:{name:Art;className?:string;motion?:Motion;eager?:boolean;style?:CSSProperties}){
  const [width,height]=sizes[name];
  return <span className={`pm-art ${className}`} aria-hidden="true" style={style} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
/** A picture whose leaves and petals stir and whose water runs (lib/breeze). The plain image stands until, and unless, it does. */
export function Living({name,className='',breeze,style}:{name:Art;className?:string;breeze:Breeze;style?:CSSProperties}){
  return <span className={`pm-art ${className}`} aria-hidden="true" style={style}><Stirred name={name} breeze={breeze}/></span>;
}
function Stirred({name,breeze}:{name:Art;breeze:Breeze}){
  const image=useRef<HTMLImageElement>(null),canvas=useRef<HTMLCanvasElement>(null),[width,height]=sizes[name];
  useEffect(()=>{if(image.current&&canvas.current)return stir(image.current,canvas.current,breeze,!canvas.current.closest('[data-ambient=on]'));},[name,breeze.wind]);
  return <span className="pm-living"><img ref={image} src={asset(name)} width={width} height={height} alt="" decoding="async"/><canvas ref={canvas}/></span>;
}
const rustle:Breeze={wind:.007};
/**
 * A stem, tree or cluster that sways about `origin` in an uneven, slow rhythm (7–11s), like a garden in a light
 * breeze; `living` also lets its leaves rustle. `beat` staggers neighbours so two plants never move in step. A mirrored plant flips about the same
 * root point.
 */
export function Plant({name,className='',motion,beat=0,origin='50% 100%',eager=false,mirror=false,living=false}:{name:Art;className?:string;motion?:Motion;beat?:number;origin?:string;eager?:boolean;mirror?:boolean;living?:boolean}){
  const [width,height]=sizes[name];
  return <span className={`pm-art pm-sway ${className}`} data-mirror={mirror||undefined} aria-hidden="true" style={{'--pm-beat':`${beat*-2.3}s`,'--pm-sway-time':`${7+(beat%4)*1.3}s`,...pivot(origin,mirror)} as CSSProperties} {...motion}>{living?<Stirred name={name} breeze={rustle}/>:<img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/>}</span>;
}
function pivot(origin:string,mirror:boolean):Record<string,string>{
  if(!mirror)return {'--pm-origin':origin};
  const [x='50%',...rest]=origin.split(' '),screen=x.endsWith('%')?parseFloat(x):50;
  return {'--pm-origin':[`${100-screen}%`,...rest].join(' '),'--pm-flip':`${2*screen-100}%`};
}

/** Splits text into user-perceived characters (accents and emoji stay whole); falls back to code points. */
export function graphemes(text:string):string[]{
  const Segmenter=(Intl as unknown as {Segmenter?:new(locale?:string,options?:{granularity:'grapheme'})=>{segment:(input:string)=>Iterable<{segment:string}>}}).Segmenter;
  return Segmenter?[...new Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(part=>part.segment):Array.from(text);
}
/** Milliseconds between two typed letters: quick for long paragraphs, never longer than 2.4s for the whole line. */
export const typeStep=(length:number)=>Math.round(Math.max(9,Math.min(42,2400/Math.max(1,length))));

/**
 * A line set letter by letter like the reference's typewriter captions. Readers get the whole text at once (an
 * sr-only copy); the letters are aria-hidden and grouped by word so the line still wraps between words.
 */
export function Typed({text,as:Tag='p',className='',at}:{text:string;as?:'p'|'h2'|'h3'|'span'|'time';className?:string;at?:number}){
  if(!text)return null;
  let index=0;
  const words=text.split(/(\s+)/);
  return <Tag className={`pm-typed ${className}`} {...reveal('type',at)} style={{'--pm-step':`${typeStep(graphemes(text).length)}ms`} as CSSProperties}>
    <span className="sr-only">{text}</span>
    <span aria-hidden="true">{words.map((word,w)=>/^\s+$/.test(word)?' ':<span className="pm-word" key={w}>{graphemes(word).map((letter,l)=><span className="pm-ch" key={l} style={{'--i':index++} as CSSProperties}>{letter}</span>)}</span>)}</span>
  </Tag>;
}

/** A script line that is drawn on from left to right, the ink sharpening as it goes. */
export function Script({children,as:Tag='h2',className='',motion=reveal('write')}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`pm-script ${className}`} {...motion}>{children}</Tag>;
}
export function Caps({children,className='',motion=reveal('rise')}:{children:ReactNode;className?:string;motion?:Motion}){
  return <p className={`pm-caps ${className}`} {...motion}>{children}</p>;
}

/**
 * A photograph behind an arched stone window wound with peonies: the picture fills the opening below the
 * transom, so no glazing bar ever crosses a face; the arch above it is glass. The painted frame lies over both. Without a usable photo the window shows the initial instead.
 */
export function PhotoFrame({src,alt,fallback,priority=false,className='',motion}:{src?:string;alt:string;fallback:string;priority?:boolean;className?:string;motion?:Motion}){
  const [width,height]=sizes['pm-photo-frame'];
  return <figure className={`pm-frame ${className}`} {...motion}>
    <span className="pm-frame-window"><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></span>
    <img className="pm-frame-art" src={asset('pm-photo-frame')} width={width} height={height} alt="" aria-hidden="true" loading={priority?'eager':'lazy'} decoding="async"/>
  </figure>;
}

/** Watercolour paper for long copy and forms: a fine wash line inside its edge and a sprig of peonies on two corners. */
export function PaperCard({children,className='',motion,as:Tag='div'}:{children:ReactNode;className?:string;motion?:Motion;as?:'div'|'article'|'section'}){
  return <Tag className={`pm-paper ${className}`} {...motion}>
    <Plant name="pm-peony-cluster" className="pm-paper-sprig pm-paper-sprig-top" origin="0% 0%" mirror beat={1}/><Plant name="pm-peony-cluster" className="pm-paper-sprig pm-paper-sprig-foot" origin="0% 100%" beat={2}/>
    {children}
  </Tag>;
}

/**
 * A white dove in flight: one strip of eight painted poses, a full wingbeat with bending wrists and spreading primaries,
 * stepped in CSS. It beats five times and climbs, then glides and sinks a little. The painting faces right; `flip` turns
 * it to the left. `beat` gives each bird its own rhythm.
 */
export function Dove({className='',flip=false,beat}:{className?:string;flip?:boolean;beat?:number}){
  const [width,height]=sizes['pm-dove-flight'];
  return <span className={`pm-dove ${className}`} data-flip={flip||undefined} aria-hidden="true" style={beat===undefined?undefined:{'--flap':`${3.6+(beat%3)*.28}s`,'--flap-at':`${beat*-1.3}s`} as CSSProperties}>
    <i><b><img src={asset('pm-dove-flight')} width={width} height={height} alt="" decoding="async"/></b></i>
  </span>;
}

/** A small, distant flock that crosses the sky from right to left soon after its picture appears, and now and then again. */
export function Birds(){
  return <div className="pm-birds">{Array.from({length:7},(_,index)=><Dove key={index} beat={index} flip/>)}</div>;
}

const wings=()=>{const [width,height]=sizes['pm-butterfly-glow'];return <>{(['left','right'] as const).map(side=><img key={side} className={`pm-wing-${side}`} src={asset('pm-butterfly-glow')} width={width} height={height} alt="" decoding="async"/>)}</>;};
/** A glowing blush butterfly: one painted wing pair, mirrored, folding about the body. It hovers where it is placed. */
export function Butterfly({className='',motion}:{className?:string;motion?:Motion}){
  return <span className={`pm-art pm-butterfly ${className}`} aria-hidden="true" {...motion}><i>{wings()}</i></span>;
}

/** The garden's living air (Warisan ambient): glowing butterflies wander over the flowers, a few petals lift off them. */
export function Petals(){
  return <div className="pm-petals" aria-hidden="true">
    {Array.from({length:9},(_,index)=><span key={index} style={{left:`${(index*37+9)%94}%`,'--fall':`${9+(index*5)%7}s`,'--delay':`${-index*2.6}s`,'--size':`${9+(index*7)%8}px`,'--drift':index%2?'-46px':'52px'} as CSSProperties}><img src={asset('pm-petal')} width={96} height={93} alt="" loading="lazy" decoding="async"/></span>)}
    {[0,1,2].map(index=><b className={`pm-butterfly pm-wander pm-wander-${index+1}`} key={`b-${index}`}><i>{wings()}</i></b>)}
  </div>;
}

/** Line icons for the agenda and attire cards. */
export const Icon=({name}:{name:'rings'|'glasses'|'suit'|'gown'})=><svg className="pm-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{{
  rings:<><circle cx="25" cy="38" r="14"/><circle cx="39" cy="38" r="14"/><path d="M35 16l4-6 4 6-4 4z"/></>,
  glasses:<><path d="M14 10h14l-2 14a5 5 0 01-10 0z"/><path d="M21 29v20M15 50h12"/><path d="M36 14l13-4 3 13a5 5 0 01-9.6 2.6z"/><path d="M47 30l5 18M45 49l11-3"/><path d="M30 6l2-4M33 8l4-2"/></>,
  suit:<><path d="M22 10l10 10 10-10 10 6-4 40H16l-4-40z"/><path d="M32 20v36M26 12l6 14 6-14M28 34h0M28 42h0"/></>,
  gown:<><path d="M26 8c0 6 2 10 6 10s6-4 6-10M26 18l-4 14 10 4 10-4-4-14"/><path d="M22 32L12 58h40L42 32"/></>,
}[name]}</svg>;
