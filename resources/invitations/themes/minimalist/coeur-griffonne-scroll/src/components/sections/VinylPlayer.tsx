import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {VOLUME_STEPS,useAudio} from '../AudioProvider';
import {Doodle,Icon,adorn,reveal} from '../Stationery';

/**
 * The reference's record player: a blush sleeve with the couple dancing on it, the record half out of
 * the sleeve. Play slides the record further out, lowers the tone arm onto it and spins it; the two
 * speaker buttons step the volume. Hidden when the invitation has no song.
 */
export default function VinylPlayer({music,locale}:{music:InvitationConfig['music'];locale:Locale}){
  const control=useAudio(),t=getCopy(locale);
  if(!control?.available)return null;
  const level=Math.round(VOLUME_STEPS[control.volume]*100);
  return <section className="cg-player" aria-label={t.musicTitle} data-cg-group data-playing={control.playing} data-slide-interactive>
    <div className="cg-player-deck" {...reveal('toss')}>
      <div className="cg-record"><Doodle name="cg-vinyl" className="cg-record-disc"/></div>
      <div className="cg-sleeve">
        <Doodle name="cg-couple-dance" className="cg-sleeve-art"/>
        <div className="cg-volume" role="group" aria-label={`${t.musicTitle}: ${level}%`}>
          <button type="button" onClick={control.louder} disabled={control.volume>=VOLUME_STEPS.length-1} aria-label={t.louder}><Icon name="plus"/></button>
          <span className="cg-volume-bars" aria-hidden="true">{VOLUME_STEPS.slice(1).map((_,index)=><i key={index} data-on={index<control.volume}/>)}</span>
          <button type="button" onClick={control.quieter} disabled={control.volume<=0} aria-label={t.quieter}><Icon name="minus"/></button>
        </div>
      </div>
      <Doodle name="cg-tonearm" className="cg-tonearm"/>
      <button type="button" className="cg-play" aria-pressed={control.playing} aria-label={control.playing?t.musicPause:t.musicPlay} onClick={control.toggle}><Icon name={control.playing?'pause':'play'}/></button>
    </div>
    <p className="cg-player-caption" {...reveal('rise')}>{music.title?<><strong>{music.title}</strong>{music.artist&&<span>{music.artist}</span>}</>:t.musicHint}</p>
    {control.failed&&<p className="cg-feedback" role="status">{t.musicError}</p>}
    <Doodle name="cg-sparkles" className="cg-player-sparkles" boil motion={adorn('stick')}/>
  </section>;
}
