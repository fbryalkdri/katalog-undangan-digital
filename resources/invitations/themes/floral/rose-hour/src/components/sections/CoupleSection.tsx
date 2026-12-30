import type {InvitationConfig,Locale,Person} from '../../lib/config-types';
import {instagramUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {goToScene} from '../../lib/useRoseHourMotion';
import {Backdrop,Door,Ornament,Script,longestWord} from '../Stationery';
import type {CSSProperties} from 'react';

/**
 * Two little doors in the garden. Scrolling on, or a tap on a door, brings the camera to the bride and then to the groom
 * while the other door falls out of focus; nobody has to find a hidden button to read the families' names.
 */
export default function CoupleSection({couple,locale,premium}:{couple:InvitationConfig['couple'];locale:Locale;premium:boolean}){
  const t=getCopy(locale),people:[('bride'|'groom'),Person][]=[['bride',couple.bride],['groom',couple.groom]];
  return <div className="rh-meet" data-rh-scenes="all,bride,groom">
    <Backdrop art="garden"/>
    <div className="rh-meet-stage" data-stage="all">
      <div className="rh-meet-camera">{people.map(([side,person])=><button type="button" key={side} className={`rh-meet-door rh-meet-${side}`} aria-label={`${side==='bride'?t.bride:t.groom}: ${person.fullName||person.name}`} onClick={event=>goToScene(event.currentTarget,side)}>
        <Door photos={[{src:person.photo,alt:`${t.photo} ${person.name}`}]} fallback={person.name.slice(0,1)}/><span className="rh-meet-plate"><b>{person.name}</b></span>
      </button>)}</div>
      {premium&&<Ornament name="rh-corner" className="rh-meet-corner rh-meet-corner-right"/>}
      <div className="rh-meet-words rh-part" data-at="all" data-state="active"><Script>{t.couple}</Script><p className="rh-lede">{t.coupleIntro}</p></div>
      {people.map(([side,person])=>{const ig=instagramUrl(person.instagram);return <article className="rh-meet-words rh-person rh-part" key={side} data-at={side} data-state="upcoming" style={{'--word':longestWord(person.fullName||person.name)} as CSSProperties}>
        <p className="rh-label-text">{side==='bride'?t.bride:t.groom}</p>
        <h3 className="rh-script">{person.fullName||person.name}</h3>
        <p className="rh-parents">{person.parents}</p>
        {ig&&<a className="rh-ig" href={ig} target="_blank" rel="noopener noreferrer" onFocus={event=>{if(event.currentTarget.matches(':focus-visible'))goToScene(event.currentTarget,side);}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}
      </article>;})}
    </div>
  </div>;
}
