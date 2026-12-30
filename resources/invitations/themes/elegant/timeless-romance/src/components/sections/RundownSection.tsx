import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Ornament,Script,aos} from '../Stationery';

/**
 * The reference's rundown: one gilt frame, tied with a ribbon and carrying an hourglass, travels from moment
 * to moment as the page moves (see useTimelessMotion); the hourglass turns over at every step.
 */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);let position=0;
  return <div className="tr-sec tr-rundown"><Script>{t.rundown}</Script>
    <div className="tr-programme" data-tr-programme>
      <div className="tr-cartouche" aria-hidden="true" {...aos('fade',1900,800)}>
        <Ornament name="tr-cartouche" className="tr-cartouche-frame"/>
        <Ornament name="tr-ribbon" className="tr-cartouche-ribbon"/>
        <Ornament name="tr-hourglass" className="tr-cartouche-glass"/>
      </div>
      {(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section className="tr-itinerary" key={group}>
        <h3 className="tr-caps" {...aos('fade-up',1200,300)}>{config.events[group].title||t[group]}</h3>
        <ol>{config.rundown[group].map((item,index)=>{const first=position++===0;return <li key={index} data-active={first?'true':'false'} style={{'--i':index} as CSSProperties}>
          <span className="tr-moment" {...aos('fade-up',1200,200+index*150)}>{item.time&&<time>{item.time}</time>}{item.time&&<i aria-hidden="true"/>}<span>{item.title}</span></span>
        </li>;})}</ol>
      </section>)}
    </div>
    <span className="tr-tear" aria-hidden="true"/>
  </div>;
}
