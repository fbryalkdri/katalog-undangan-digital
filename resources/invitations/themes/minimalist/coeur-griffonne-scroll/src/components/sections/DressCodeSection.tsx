import {useRef,useState,type CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Doodle,Heading,Icon,adorn,reveal} from '../Stationery';

/** A colour-guide code for a chip, derived from its hex so every colour gets a stable number. */
export function chipCode(hex:string){
  const value=parseInt(hex.slice(1),16),r=value>>16,g=(value>>8)&255,b=value&255;
  const light=Math.round((Math.max(r,g,b)+Math.min(r,g,b))/5.1),hue=Math.round(((value%997)/997)*99);
  return `${String(Math.min(19,Math.max(11,Math.round(light/5)))).padStart(2,'0')}-${String(hue).padStart(2,'0')}${String(light%100).padStart(2,'0')}`;
}

/**
 * The reference's dress-code slider: each wedding colour as a printer's colour-guide chip (a block of
 * the colour over a white label with its code and name), fanned in a row that the guest swipes
 * through, with arrows and a dot per chip. Notes for ladies and gentlemen and what to avoid follow.
 */
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  const track=useRef<HTMLDivElement>(null),[current,setCurrent]=useState(0);
  const go=(index:number)=>{const node=track.current,chip=node?.children[Math.max(0,Math.min(colors.length-1,index))] as HTMLElement|undefined;if(node&&chip)node.scrollTo({left:chip.offsetLeft-(node.clientWidth-chip.clientWidth)/2,behavior:'smooth'});};
  return <div className="cg-sec cg-dresscode" data-cg-group>
    <Doodle name="cg-bow" className="cg-dress-bow" boil motion={adorn('stick')}/>
    <Heading>{t.dresscode}</Heading>
    {config.dressCode.theme&&<p className="cg-script cg-dress-theme" {...reveal('write')}>{config.dressCode.theme}</p>}
    <p className="cg-lede" {...reveal('rise')}>{config.dressCode.description||t.dressIntro}</p>
    {colors.length>0&&<>
      <div className="cg-chips" ref={track} tabIndex={0} role="region" aria-label={`${t.palette}. ${t.swipeColors}`} data-slide-interactive {...reveal('left')}
        onScroll={()=>{const node=track.current;if(!node)return;const centre=node.scrollLeft+node.clientWidth/2;let best=0,distance=Infinity;[...node.children].forEach((child,index)=>{const el=child as HTMLElement,gap=Math.abs(el.offsetLeft+el.clientWidth/2-centre);if(gap<distance){distance=gap;best=index;}});setCurrent(best);}}
        onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();go(current+(event.key==='ArrowRight'?1:-1));}}}>
        {colors.map((color,index)=><figure key={color.hex+color.name+index} className="cg-chip" data-dress-swatch="true" data-active={index===current} style={{'--cg-chip':color.hex,'--cg-tilt':`${[-3,2,-1.5,3,-2.5][index%5]}deg`} as CSSProperties} aria-label={`${t.colorCard} ${index+1}: ${color.name}`}>
          <span className="cg-chip-colour" aria-hidden="true"/>
          <figcaption><strong>CONTOH</strong><small>No. {chipCode(color.hex)}</small><span>{color.name}</span></figcaption>
        </figure>)}
      </div>
      {colors.length>1&&<div className="cg-chip-nav">
        <button type="button" aria-label={locale==='en'?'Previous colour':'Warna sebelumnya'} disabled={current===0} onClick={()=>go(current-1)}><Icon name="arrow-left"/></button>
        <p className="cg-dots" aria-hidden="true">{colors.map((_,index)=><i key={index} data-active={index===current}/>)}</p>
        <button type="button" aria-label={locale==='en'?'Next colour':'Warna berikutnya'} disabled={current===colors.length-1} onClick={()=>go(current+1)}><Icon name="arrow-right"/></button>
        <p className="sr-only" aria-live="polite">{current+1} / {colors.length}: {colors[current]?.name}</p>
      </div>}
    </>}
    <div className="cg-attire-notes" {...reveal('rise')}>
      <p><strong>{t.ladies}</strong>{locale==='en'?'Dresses or kebaya in the colours above.':'Gaun atau kebaya dalam warna-warna di atas.'}</p>
      <p><strong>{t.gentlemen}</strong>{locale==='en'?'A suit or batik with an accent from the palette.':'Jas atau batik dengan aksen dari palet.'}</p>
    </div>
    {config.dressCode.avoid.length>0&&<aside className="cg-avoid" {...reveal('rise')}><h3>{t.avoid}</h3><ul>{config.dressCode.avoid.map((note,index)=><li key={index}>{note}</li>)}</ul></aside>}
  </div>;
}
