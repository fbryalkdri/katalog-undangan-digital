import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Doodle,Note,adorn,reveal} from '../Stationery';

/**
 * The cover is assembled in front of the guest like a scrapbook page: the photograph is tossed onto
 * the blush heart, the ribbon frame is pressed around it, "Hooray!" is written in, the speech bubble
 * sticks on, then "We're getting married" is inked across the bottom and the names settle beneath.
 */
export const COVER_STAGES={title:0,guest:120,heart:0,photo:150,frame:450,hooray:800,bubble:1300,married:1500,names:2300,date:2450} as const;

/** Paper confetti scattered around the frame, as on the reference's cover (still; the burst is separate). */
const SCATTER=[[6,14,-24,'a'],[90,10,18,'b'],[94,36,-40,'a'],[3,46,36,'c'],[88,62,-12,'b'],[8,70,22,'a'],[80,86,48,'c'],[16,92,-30,'b']] as const;

export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true),names=`${couple.bride.name} & ${couple.groom.name}`;
  return <div className="cg-cover" data-cg-group data-has-photo={!!hero}>
    <header className="cg-cover-top">
      <p className="cg-caps" {...reveal('fall',COVER_STAGES.title)}>{title||t.cover}</p>
      {guest&&<p className="cg-guest" {...reveal('fall',COVER_STAGES.guest)}><small>{t.for}</small><strong>{guest}</strong></p>}
    </header>
    <div className="cg-cover-stage">
      {SCATTER.map(([x,y,r,tone],index)=><i key={index} className="cg-scrap" data-tone={tone} style={{left:`${x}%`,top:`${y}%`,rotate:`${r}deg`}} aria-hidden="true" {...adorn('stick',COVER_STAGES.frame+index*70)}/>)}
      <Doodle name="cg-heart" className="cg-cover-heart" eager motion={adorn('zoom-in',COVER_STAGES.heart)}/>
      <figure className="cg-cover-photo" {...reveal('toss',COVER_STAGES.photo)}>
        {hero?<img src={hero} alt={names} fetchPriority="high" decoding="async"/>:<span className="cg-photo-fallback" role="img" aria-label={names}>{couple.bride.name.slice(0,1)}</span>}
      </figure>
      <Doodle name="cg-frame-ribbon" className="cg-cover-frame" eager motion={adorn('stick',COVER_STAGES.frame)}/>
      <p className="cg-script cg-hooray" {...reveal('write',COVER_STAGES.hooray)}>{t.hooray}</p>
      <div className="cg-bubble" {...adorn('stick',COVER_STAGES.bubble)}><Doodle name="cg-bubble" eager/><Note>{t.finally}</Note></div>
    </div>
    <h1 className="cg-cover-title">
      <span className="cg-script cg-married" {...reveal('write',COVER_STAGES.married)}>{t.married}</span>
      <span className="cg-cover-names" {...reveal('rise',COVER_STAGES.names)}>{couple.bride.name} <span className="cg-amp">&amp;</span> {couple.groom.name}</span>
    </h1>
    <p className="cg-caps cg-cover-date" {...reveal('rise',COVER_STAGES.date)}>{formatDate(weddingDate,locale)}</p>
  </div>;
}
