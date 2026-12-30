import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {PaperCard,Script,reveal} from '../Stationery';

/**
 * The day on a lace-cornered card: each ceremony named in script, its moments on a hairline rail with
 * small pearl stops, the time on the left and the moment on the right.
 */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="isg-sec isg-rundown" data-isg-group>
    <Script>{t.rundown}</Script>
    <PaperCard className="isg-rundown-card" motion={reveal('rise')}>
      {(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section className="isg-itinerary" key={group}>
        <h3 className="isg-script">{config.events[group].title||t[group]}</h3>
        <ol>{config.rundown[group].map((item,index)=><li key={index}><time>{item.time}</time><span>{item.title}</span></li>)}</ol>
      </section>)}
    </PaperCard>
  </div>;
}
