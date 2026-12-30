import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import Photo from "../Photo";
import { Art, NameSeal, motionProps } from "../Ornaments";

/**
 * The first page is what waits behind the moon gate: its round portrait sits exactly where the gate's opening was
 * (--eh-gate-* in globals.css mirrors public/opening.css). Scenery and portrait are already there as the doors part;
 * flowers and clouds follow while the guest walks through, then the words one line at a time.
 */
export default function CoverSection({couple,weddingDate,title="",guest="",locale="id",photo}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;locale?:Locale;photo?:string;master?:boolean}) {
  const t=getCopy(locale);
  return <div className="eh-cover">
    <Art name="ink-landscape" className="eh-cover-landscape" eager reveal="zoom-out" duration={900} delay={0}/>
    <div className="eh-cover-stage">
      <Art name="xiangyun" className="eh-cover-cloud eh-cover-cloud-start" eager reveal="zoom-in" duration={1400} delay={1300}/>
      <Art name="xiangyun" className="eh-cover-cloud eh-cover-cloud-end" eager reveal="zoom-in" duration={1400} delay={1450}/>
      <span className="eh-cover-arch" aria-hidden="true" {...motionProps({reveal:"zoom-in-up",duration:900,delay:0})}/>
      <div className="eh-moon eh-cover-moon" {...motionProps({reveal:"zoom-out",duration:900,delay:0})}>
        <span className="eh-moon-window"><Photo src={photo} eager alt={locale==="id"?`Foto ${couple.groom.name} dan ${couple.bride.name}`:`${couple.groom.name} and ${couple.bride.name}`} fallback={<NameSeal first={couple.groom.name} second={couple.bride.name}/>}/></span>
        <Art name="moon-frame" className="eh-moon-frame" eager/>
      </div>
      <div className="eh-florals eh-cover-florals" aria-hidden="true">
        <Art name="peony-left" className="eh-floral-back eh-floral-back-start" eager reveal="fade-up-right" duration={1500} delay={1750} sway={5}/>
        <Art name="peony-right" className="eh-floral-back eh-floral-back-end" eager reveal="fade-up-left" duration={1500} delay={1900} sway={5}/>
        <Art name="floral-corner-left" className="eh-floral eh-floral-start" eager reveal="fade-up-right" duration={1500} delay={1450} sway={4}/>
        <Art name="floral-corner-right" className="eh-floral eh-floral-end" eager reveal="fade-up-left" duration={1500} delay={1600} sway={3}/>
      </div>
    </div>
    <div className="eh-cover-copy">
      <p className="eh-cover-kicker" {...motionProps({reveal:"fade-up",duration:1000,delay:1900})}>{title||t.invitation}</p>
      <h1 className="eh-cover-names" {...motionProps({reveal:"fade-up",duration:1200,delay:2050})}><span>{couple.groom.name}</span> <em>&amp;</em> <span>{couple.bride.name}</span></h1>
      <time className="eh-cover-date" dateTime={weddingDate||undefined} {...motionProps({reveal:"fade-up",duration:1000,delay:2250})}>{formatDate(weddingDate,locale)}</time>
      <p className="eh-cover-guest" {...motionProps({reveal:"fade-up",duration:1000,delay:2450})}><span>{t.guest}</span><strong>{guest||t.guestDefault}</strong></p>
    </div>
  </div>;
}
