import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {asset,formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Door,Ornament,longestWord} from '../Stationery';

export const QUOTE_LINE=90;

/**
 * One standing garden, five scenes. The opening screen (rose-hour-opening-scene.blade.php) is the first of them, drawn
 * with the same classes from public/opening.css, so it can dissolve without a jump. Scrolling then changes the scene:
 * the names, the couple at their door with their line, a letter inside the pocket watch, a promise in it, and at last
 * the camera goes through the watch into the sky where the next section is waiting.
 */
export default function CoverSection({couple,weddingDate,title,locale='id',photos=[],premium=false}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;locale?:Locale;photos?:{src:string;alt:string}[];premium?:boolean}){
  const t=getCopy(locale),names=`${couple.bride.name} & ${couple.groom.name}`,shown=photos.filter(photo=>safeUrl(photo.src,true)).slice(0,2);
  const day=new Date(weddingDate),weekday=Number.isNaN(day.getTime())?'':`${new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone:'Asia/Jakarta',weekday:'long'}).format(day)}, `;
  // A line fits here; a verse is read in full with the greeting instead.
  const line=couple.quote&&couple.quote.length<=QUOTE_LINE?couple.quote:t.coupleIntro;
  return <div className="rh-journey" data-rh-scenes="cover,quote,letter,promise,enter">
    <div className="rh-stage" data-stage="cover" data-has-photo={shown.length>0} style={{'--word':longestWord(couple.bride.name,couple.groom.name),'--line':Array.from(names).length} as CSSProperties}>
      <img className="rh-stage-sky" src={asset('rh-sky')} alt="" aria-hidden="true" decoding="async"/>
      <div className="rh-scene">
        <img className="rh-stage-garden" src={asset('rh-garden')} alt="" aria-hidden="true" decoding="async"/>
        <div className="rh-stage-door rh-part" data-at="cover quote" data-state="active">{shown.length>0&&<Door photos={shown.map(photo=>({...photo,alt:names}))} fallback={couple.bride.name.slice(0,1)} priority/>}</div>
        <Ornament name="rh-watch" className="rh-stage-watch rh-part" eager data-at="letter promise" data-state="upcoming"/>
        <Ornament name="rh-corner" className="rh-stage-corner rh-stage-corner-right" eager/>
        {premium&&<Ornament name="rh-hare" className="rh-stage-hare rh-part" eager data-at="letter promise" data-state="upcoming"/>}
        <Ornament name="rh-crown" className="rh-stage-crown" eager/>
        <Ornament name="rh-key" className="rh-stage-key" eager/>
        <div className="rh-stage-copy rh-part" data-at="cover" data-state="active"><p className="rh-stage-title">{title||t.cover}</p><h1 className="rh-stage-names">{couple.bride.name} &amp; {couple.groom.name}</h1><p className="rh-stage-date">{weekday}{formatDate(weddingDate,locale)}</p></div>
        <blockquote className="rh-stage-copy rh-stage-quote rh-part" data-at="quote" data-state="upcoming"><p>{line}</p></blockquote>
        <div className="rh-stage-dial rh-part" data-at="letter" data-state="upcoming"><p className="rh-stage-title">{t.letterTitle}</p><p className="rh-dial-script">{t.letter}</p></div>
        <div className="rh-stage-dial rh-part" data-at="promise" data-state="upcoming"><p className="rh-dial-words">{t.promise}</p><p className="rh-stage-title">{names}</p></div>
      </div>
    </div>
  </div>;
}
