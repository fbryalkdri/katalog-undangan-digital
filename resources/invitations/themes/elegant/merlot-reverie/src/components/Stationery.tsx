import type {CSSProperties,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/** Each part names its own entrance below the journey; the shared observer flips `data-mr-state`. */
export type Kind='write'|'fade'|'rise'|'photo'|'card'|'left'|'right';
export type Motion={'data-mr-reveal':Kind;style:CSSProperties};
export function reveal(kind:Kind,duration=1200,delay=0):Motion{
  return {'data-mr-reveal':kind,style:{'--mr-dur':`${duration}ms`,'--mr-delay':`${delay}ms`} as CSSProperties};
}

export type Art='mr-bouquet'|'mr-bouquet-two'|'mr-spray-merlot'|'mr-spray-blush'|'mr-spray-bronze'|'mr-sprig-gold'|'mr-flecks'|'mr-wash-corner'|'mr-wash-wide'|'mr-wash-tall'|'mr-medallion'|'mr-clip'
  |'mr-near-merlot'|'mr-near-gold'|'mr-cord'|'mr-silk'|'mr-envelope'|'mr-parcel'|'mr-bed'|'mr-petal';
/* sizes:begin (written by build-assets.mjs) */
const sizes:Record<Art,[number,number]>={"mr-bouquet":[760,756],"mr-bouquet-two":[760,752],"mr-spray-merlot":[380,946],"mr-spray-blush":[380,1021],"mr-spray-bronze":[420,710],"mr-sprig-gold":[420,752],"mr-flecks":[480,465],"mr-wash-corner":[1100,1100],"mr-wash-wide":[900,300],"mr-wash-tall":[460,1380],"mr-medallion":[820,820],"mr-clip":[130,590],"mr-near-merlot":[620,880],"mr-near-gold":[620,881],"mr-cord":[1440,40],"mr-silk":[460,585],"mr-envelope":[760,796],"mr-parcel":[620,704],"mr-bed":[1500,477],"mr-petal":[150,150]};
/* sizes:end */

/** Decorative artwork; never announced to assistive technology. */
export function Ornament({name,className='',eager=false,motion,style}:{name:Art;className?:string;eager?:boolean;motion?:Motion;style?:CSSProperties}){
  const [width,height]=sizes[name]??[1,1];
  return <span className={`mr-art ${className}`} aria-hidden="true" {...motion} style={{...motion?.style,...style}}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false}/></span>;
}

/** [art, left %, top %, width in units (100 = the short side of a phone; negative = mirrored), turn in degrees, depth, bend]. Depth is how
 *  far a piece floats from the paper; washes are soaked into it and barely move the other way. */
export type Leaf=[Art,number,number,number,number,number?,number?];
const nature=(name:Art):[number,number]=>name.startsWith('mr-wash')?[-.08,0]:name==='mr-flecks'?[.1,0]:name==='mr-sprig-gold'?[.42,1.3]:name.startsWith('mr-spray')?[.36,1.2]:[.28,.9];
export function Leaves({pieces,flow=false,premium=true}:{pieces:Leaf[];flow?:boolean;premium?:boolean}){
  return <div className="mr-leaves" aria-hidden="true">{pieces.filter(([name],index)=>premium||name.startsWith('mr-wash')||index<3).map(([name,x,y,w,turn,depth,bend],index)=>{
    const [z,b]=nature(name),data=flow?{'data-mr-drift':depth??z}:{'data-mr-depth':depth??z};
    return <span key={index} className={`mr-leaf${name.startsWith('mr-wash')?' mr-soaked':''}`} {...data} data-bend={bend??b} data-turn={turn} style={{left:`${x}%`,top:`${y}%`,width:`calc(${Math.abs(w)}*var(--u))`,transform:`rotate(${turn}deg)`}}><Ornament name={name} eager={!flow} className={w<0?'mr-mirror':''}/></span>;
  })}</div>;
}

/** A stop on the journey. Its parts carry `data-mr-in`; the camera decides when each comes to rest. */
export function Station({kind,leaves,premium,children}:{kind:string;leaves:Leaf[];premium:boolean;children:ReactNode}){
  return <article className={`mr-station mr-station-${kind}`} data-mr-station={kind}><Leaves pieces={leaves} premium={premium}/><div className="mr-station-body">{children}</div></article>;
}

export function Script({children,as:Tag='h2',className='',motion=reveal('write',1900)}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`mr-script ${className}`} {...motion}>{children}</Tag>;
}

/** An instant print held by a small brass clip. */
export function Print({src,alt,fallback,priority=false,className='',children}:{src?:string;alt:string;fallback:string;priority?:boolean;className?:string;children?:ReactNode}){
  return <span className={`mr-print ${className}`}><Ornament name="mr-clip" className="mr-clip" eager={priority}/><span className="mr-print-photo"><Photo src={src} alt={alt} priority={priority} fallback={fallback}/>{children}</span></span>;
}

/** Longest single name, for `--word`: script is sized so that no name is broken in two. */
export function longestWord(...names:string[]){return Math.max(1,...names.join(' ').split(/\s+/).map(word=>Array.from(word).length));}
/** The script's two measures: `--word`, the longest word, and `--long`, the longest name. */
export const nameSize=(...names:string[])=>({'--word':longestWord(...names),'--long':Math.max(...names.map(name=>Array.from(name).length))}) as CSSProperties;
