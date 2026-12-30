import type {CSSProperties,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import {minutesOf} from '../lib/useRoseHourMotion';
import Photo from './Photo';

/** How an element arrives; duration and delay travel as CSS variables, the shared observer flips `data-rh-state`. */
export type Kind='write'|'fade'|'rise'|'drop'|'right'|'pop'|'flip';
export type Motion={'data-rh-reveal':Kind;style:CSSProperties};
export function reveal(kind:Kind,duration=1200,delay=0):Motion{
  return {'data-rh-reveal':kind,style:{'--rh-dur':`${duration}ms`,'--rh-delay':`${delay}ms`} as CSSProperties};
}

export type Art='rh-crown'|'rh-garland'|'rh-corner'|'rh-rosebed'|'rh-key'|'rh-door'|'rh-watch'|'rh-watch-face'|'rh-hare'|'rh-teacup'|'rh-petal'|'rh-gown'|'rh-suit'
  |'rh-branch'|'rh-climber'|'rh-wreath'|'rh-pavilion'|'rh-toast'|'rh-letter'|'rh-gift'|'rh-doves';
/* sizes:begin (written by build-assets.mjs) */
const sizes:Record<Art,[number,number]>={"rh-crown":[1200,800],"rh-garland":[1200,261],"rh-corner":[560,601],"rh-rosebed":[1200,377],"rh-key":[200,1093],"rh-door":[820,1233],"rh-watch":[900,1185],"rh-watch-face":[520,691],"rh-hare":[520,608],"rh-gown":[420,621],"rh-suit":[360,916],"rh-teacup":[480,422],"rh-branch":[900,394],"rh-climber":[420,2094],"rh-wreath":[900,897],"rh-pavilion":[900,1043],"rh-toast":[520,413],"rh-letter":[560,340],"rh-gift":[480,438],"rh-doves":[700,433],"rh-petal":[220,208]};
/* sizes:end */

/** Decorative artwork; never announced to assistive technology. Placement lives on the span so sway can own the image. */
export function Ornament({name,className='',eager=false,motion,style,...rest}:{name:Art;className?:string;eager?:boolean;motion?:Motion;style?:CSSProperties;'data-at'?:string;'data-state'?:string}){
  const [width,height]=sizes[name]??[1,1];
  return <span className={`rh-art ${className}`} aria-hidden="true" {...rest} {...motion} style={{...motion?.style,...style}}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false}/></span>;
}
export function Script({children,as:Tag='h2',className='',motion=reveal('write',2000)}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`rh-script ${className}`} {...motion}>{children}</Tag>;
}

/** A painting that stands still while its section scrolls over it. `soft` is the painting out of focus, for reading on. */
export function Backdrop({art}:{art:'sky'|'garden'|'garden-soft'}){
  return <div className="rh-backdrop" aria-hidden="true"><img src={asset(`rh-${art}`)} alt="" loading="lazy" decoding="async" draggable={false}/></div>;
}
/** The swag of roses that hangs over the seam between two sections. */
export function Seam(){return <Ornament name="rh-garland" className="rh-seam" motion={reveal('drop',1600)}/>;}

/** Photographs behind the little garden door; with two, the door's step in the cover decides which one shows. */
export function Door({photos,fallback,priority=false,className='',motion}:{photos:{src?:string;alt:string}[];fallback:string;priority?:boolean;className?:string;motion?:Motion}){
  return <figure className={`rh-door ${className}`} {...motion}><span className="rh-door-window">{photos.map((photo,index)=><Photo key={index} src={photo.src} alt={index?'':photo.alt} priority={priority&&index===0} fallback={index?'':fallback}/>)}</span><Ornament name="rh-door" className="rh-door-frame" eager={priority}/></figure>;
}

/** The pocket watch without a pointless "current time": its hands turn to the hour of the event it stands for. */
export function Watch({time,className='',motion}:{time?:string;className?:string;motion?:Motion}){
  const minutes=time?minutesOf(time):null;
  const hands=minutes===null?{}:{'--hour':`${minutes*.5%360}deg`,'--minute':`${minutes%60*6}deg`} as CSSProperties;
  return <span className={`rh-clock ${className}`} aria-hidden="true" {...motion} style={{...motion?.style,...hands}}><Ornament name="rh-watch-face"/>
    <svg className="rh-hands" viewBox="-50 -50 100 100"><path className="rh-hand-hour" d="M-1.6 7L-2.4-17Q-6-22 0-30 6-22 2.4-17L1.6 7Z"/><path className="rh-hand-minute" d="M-1.1 9L-1.5-27Q-3.6-32 0-41 3.6-32 1.5-27L1.1 9Z"/><circle r="3.4"/></svg></span>;
}

/** Longest single name, for `--word`: script is sized so that no name is broken in two. */
export function longestWord(...names:string[]){return Math.max(1,...names.join(' ').split(/\s+/).map(word=>Array.from(word).length));}
