import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Caps,Icon,PaperCard,Plant,Script,adorn,reveal} from '../Stationery';

/**
 * A lace-cornered card: the guidance first, then the wedding colours as soft rounded chips (each
 * named beneath), the two attire icons, and what to avoid. A bouquet leans on the card's corner.
 */
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  const swatches=(label:string)=>colors.length>0&&<div className="isg-swatches" role="group" aria-label={label}>
    {colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="isg-swatch-item"><span className="isg-swatch" style={{'--isg-swatch':color.hex} as CSSProperties} aria-hidden="true"/><small>{color.name}</small></div>)}
  </div>;
  return <div className="isg-sec isg-dresscode" data-isg-group>
    <PaperCard className="isg-dress-card" motion={reveal('rise')}>
      <Script>{t.dresscode}</Script>
      {config.dressCode.theme&&<Caps className="isg-dress-theme">{config.dressCode.theme}</Caps>}
      <p className="isg-dress-note">{config.dressCode.description||t.dressIntro}</p>
      {swatches(t.palette)}
      <div className="isg-attire" aria-hidden="true"><span><Icon name="gown"/><small>{t.ladies}</small></span><span><Icon name="suit"/><small>{t.gentlemen}</small></span></div>
      {config.dressCode.avoid.length>0&&<aside className="isg-attire-avoid"><h4>{t.avoid}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
    </PaperCard>
    <Plant name="isg-bouquet" className="isg-dress-bouquet" origin="100% 100%" motion={adorn('from-bottom-right')}/>
  </div>;
}
