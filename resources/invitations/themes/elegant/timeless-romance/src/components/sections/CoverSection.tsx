import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {ArchPhoto,Candles,Chandelier,Drapes,Monogram,Ornament,aos,longestWord} from '../Stationery';

/**
 * The evening opens in the reference's order: the couple rise in the carved arch, the curtains come down
 * on both sides, then the chandelier and the monogram, and the few objects at the foot arrive last.
 */
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true),names=couple.bride.name+' & '+couple.groom.name;
  return <div className="tr-cover" data-has-photo={!!hero}>
    <Drapes eager kind="fade-down-right" delay={1200} duration={3000}/>
    <Chandelier eager delay={2600} duration={3000}/>
    <Monogram couple={couple} motion={aos('fade-down',3000,3000)}/>
    <div className="tr-cover-stage">
      <Ornament name="floral-right" className="tr-cover-peonies" eager motion={aos('zoom-in-right',2500,1650)}/>
      {hero&&<ArchPhoto src={hero} alt={names} priority fallback={couple.bride.name.slice(0,1)} motion={aos('zoom-in-up',1900,500)}/>}
      <Ornament name="tr-roses-maroon" className="tr-cover-roses" eager motion={aos('zoom-in-left',2500,2650)}/>
      <Candles eager className="tr-cover-candles" motion={aos('zoom-in-right',2500,2850)} smoke/>
    </div>
    <div className="tr-cover-copy">
      <p className="tr-eyebrow" {...aos('fade-down',3000,1200)}>{title||t.cover}</p>
      <div style={{'--word':longestWord(couple.bride.name,couple.groom.name)} as CSSProperties}><h1 className="tr-script tr-names" {...aos('write',2600,1400)}><span>{couple.bride.name} &amp;</span><span>{couple.groom.name}</span></h1></div>
      <p className="tr-date" {...aos('fade-up',3000,1200)}>{formatDate(weddingDate,locale)}</p>
      {guest&&<p className="tr-guest" {...aos('fade-up',3000,1400)}><small>{t.for}</small><strong>{guest}</strong></p>}
    </div>
  </div>;
}
