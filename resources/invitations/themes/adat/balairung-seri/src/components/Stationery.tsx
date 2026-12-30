import type {CSSProperties,HTMLAttributes,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

export type Motion=HTMLAttributes<HTMLElement>&Record<`data-${string}`,string|undefined>;
/** Marks an element for its entrance: what moves, for how long, after how long. */
export const reveal=(kind:'write'|'fade'|'rise'|'photo'|'left'|'right',duration=1200,delay=0):Motion=>({'data-bs-reveal':kind,style:{'--bs-dur':`${duration}ms`,'--bs-delay':`${delay}ms`} as CSSProperties});

export type Art='bs-crest'|'bs-border'|'bs-tepak'|'bs-cloth';
/* sizes:begin — written by build-assets.mjs */
export const sizes:Record<Art,[number,number]>={"bs-crest":[720,95],"bs-border":[1560,104],"bs-tepak":[860,507],"bs-cloth":[460,637]};
/* sizes:end */
export function Ornament({name,className='',motion,eager=false,style}:{name:Art;className?:string;motion?:Motion;eager?:boolean;style?:CSSProperties}){
  const [width,height]=sizes[name]??[1,1];
  return <span className={`bs-art ${className}`} aria-hidden="true" {...motion} style={{...motion?.style,...style}}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false}/></span>;
}
/** A stop on the walk. Its parts carry `data-bs-in`; the camera decides when each comes to rest. */
export function Station({kind,children,shade=false}:{kind:string;children:ReactNode;shade?:boolean}){
  return <article className={`bs-station bs-station-${kind}`} data-bs-station={kind}>{shade&&<i className="bs-shade" aria-hidden="true"/>}<div className="bs-station-body">{children}</div></article>;
}
/** A dark panel with a fine gold edge, the same one that greets the guest on the doors. */
export function Panel({children,className=''}:{children:ReactNode;className?:string}){
  return <div className={`bs-panel ${className}`} data-bs-in="panel"><Ornament name="bs-crest" className="bs-crest" eager/>{children}</div>;
}
export function Title({children,as:Tag='h2',className='',motion=reveal('write',1700)}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`bs-title ${className}`} {...motion}>{children}</Tag>;
}
/** A photograph in a slim gilded rim. */
export function Print({src,alt,fallback,priority=false,className=''}:{src?:string;alt:string;fallback:string;priority?:boolean;className?:string}){
  return <span className={`bs-print ${className}`}><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></span>;
}
/** Longest single word, so that no name is broken in two, and the longest name. */
export function longestWord(...names:string[]){return Math.max(1,...names.join(' ').split(/\s+/).map(word=>Array.from(word).length));}
export const nameSize=(...names:string[])=>({'--word':longestWord(...names),'--long':Math.max(...names.map(name=>Array.from(name).length))}) as CSSProperties;
