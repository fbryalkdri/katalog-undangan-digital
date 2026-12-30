import {useRef,type CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {useScrollProgress} from '../../lib/useDoodleMotion';
import {Doodle,Heading,adorn,reveal,type Art} from '../Stationery';

const ICONS:Art[]=['cg-icon-rings','cg-icon-cloche','cg-icon-cake','cg-icon-music','cg-glasses'];

/**
 * The reference's programme: one dashed line down the page, each moment a doodle on the line with its
 * time on one side and its name on the other, alternating. A red heart travels down the line as the
 * guest scrolls, inking the dashes it has passed, and every doodle it has reached comes into full colour.
 */
export default function RundownSection({config,locale,animated}:{config:InvitationConfig;locale:Locale;animated:boolean}){
  const t=getCopy(locale),line=useRef<HTMLDivElement>(null);
  useScrollProgress(line,animated);
  const moments=(['akad','resepsi'] as const).flatMap(group=>config.rundown[group].map(item=>({...item,group})));
  const count=moments.length;
  return <div className="cg-sec cg-rundown" data-cg-group>
    <Heading>{t.rundown}</Heading>
    <div className="cg-programme" ref={line} style={{'--cg-count':count} as CSSProperties}>
      <span className="cg-programme-ink" aria-hidden="true"/>
      <span className="cg-programme-heart" aria-hidden="true"><svg viewBox="0 0 40 36"><path d="M20 33C8 24 2.5 17.5 3 10.5 3.6 4.3 9.8 1.6 14.6 4c2.4 1.2 4 3 5.4 5.4C21.5 7 23.1 5.2 25.5 4c4.8-2.4 11 .3 11.6 6.5.5 7-5 13.5-17.1 22.5z"/></svg></span>
      <ol>{moments.map((item,index)=>{const first=index===0||moments[index-1].group!==item.group;
        return <li key={index} data-side={index%2?'end':'start'} style={{'--cg-at':count>1?index/(count-1):0} as CSSProperties}>
          {first&&<p className="cg-programme-group" {...reveal('fade')}>{config.events[item.group].title||t[item.group]}</p>}
          <time {...reveal(index%2?'left':'right')}>{item.time}</time>
          <Doodle name={ICONS[index%ICONS.length]} className="cg-programme-icon" motion={adorn('stick')}/>
          <span className="cg-programme-title" {...reveal(index%2?'right':'left')}>{item.title}</span>
        </li>;})}</ol>
    </div>
  </div>;
}
