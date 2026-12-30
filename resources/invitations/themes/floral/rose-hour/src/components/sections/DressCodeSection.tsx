import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {asset} from '../../lib/presentation.mjs';
import {Backdrop,Ornament,Script,reveal,type Art} from '../Stationery';

const wardrobe:Art[]=['rh-gown','rh-suit'];
/** The two garments are painted white and dyed here in the couple's own palette, so guests see the colours worn. */
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  return <div className="rh-sec rh-dresscode"><Backdrop art="garden"/>
    <Script>{t.dresscode}</Script>
    <div className="rh-dress" {...reveal('rise',1100,150)}>{config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}{config.dressCode.description&&<p>{config.dressCode.description}</p>}</div>
    {colors.length>0&&<><div className="rh-wardrobe" aria-hidden="true">{wardrobe.map((name,index)=><span className="rh-garment" key={name} {...reveal('rise',1400,index*180)}><Ornament name={name}/><i style={{'--dye':colors[index%colors.length]!.hex,WebkitMaskImage:`url(${asset(name)})`,maskImage:`url(${asset(name)})`} as CSSProperties}/></span>)}</div>
    <div className="rh-swatches" role="group" aria-label={t.palette}>{colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="rh-swatch-item" {...reveal('pop',900,index*110)}><span className="rh-swatch" style={{'--rh-swatch':color.hex} as CSSProperties} aria-hidden="true"/><small>{color.name}</small></div>)}</div></>}
    {config.dressCode.avoid.length>0&&<aside className="rh-attire-avoid" {...reveal('rise',1100)}><h4>{t.avoid}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
  </div>;
}
