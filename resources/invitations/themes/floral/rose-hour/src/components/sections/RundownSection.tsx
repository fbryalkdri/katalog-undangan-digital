import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {minutesOf} from '../../lib/useRoseHourMotion';
import {Backdrop,Ornament,Script,Watch,reveal} from '../Stationery';

/** The day by the pocket watch: it hangs beside the programme and its hands turn to whichever moment is being read. */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="rh-sec rh-rundown"><Backdrop art="sky"/>
    <Script>{t.rundown}</Script>
    <div className="rh-hours" data-rh-hours>
      <div className="rh-hours-rail" aria-hidden="true"><Watch className="rh-hours-watch" motion={reveal('drop',1600,300)}/></div>
      <div>{(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section className="rh-itinerary" key={group}><h3 {...reveal('rise',1100)}>{config.events[group].title||t[group]}</h3>
        <ol>{config.rundown[group].map((item,index)=><li key={index} data-minutes={minutesOf(item.time)??undefined} data-active="false"><div {...reveal('rise',1100,80)}><time>{item.time}</time><span>{item.title}</span></div></li>)}</ol></section>)}</div>
    </div>
    <Ornament name="rh-toast" className="rh-focal rh-toast" motion={reveal('rise',1500)}/>
  </div>;
}
