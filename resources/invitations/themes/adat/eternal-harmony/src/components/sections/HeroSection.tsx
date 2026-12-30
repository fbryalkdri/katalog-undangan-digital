import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import Photo from "../Photo";
import { Art, KnotDivider, Lanterns, NameSeal, motionProps } from "../Ornaments";

/**
 * Two hearts, choreographed like the reference's framed photo block: lanterns first, then the line,
 * the cloud wash and the framed print, close together so the section is never an empty screen.
 */
export default function HeroSection({config,locale,photo}:{config:InvitationConfig;locale:Locale;photo?:string}) {
  const t=getCopy(locale),{groom,bride,hashtag}=config.couple;
  return <div className="eh-hero">
    <Lanterns className="eh-hero-lanterns" delays={[0,250]}/>
    <p className="eh-hero-line" {...motionProps({reveal:"fade-down",duration:1400,delay:150})}>{t.heroLine}</p>
    <div className="eh-hero-print">
      <Art name="xiangyun" className="eh-hero-clouds" reveal="zoom-in" duration={2000} delay={200}/>
      <figure className="eh-polaroid" {...motionProps({reveal:"zoom-in",duration:1500,delay:350})}>
        <span className="eh-polaroid-window" {...motionProps({reveal:"zoom-out",duration:2000,delay:500})}><Photo src={photo} alt={locale==="id"?`Foto ${groom.name} dan ${bride.name}`:`${groom.name} and ${bride.name}`} fallback={<NameSeal first={groom.name} second={bride.name}/>}/></span>
        <figcaption>{groom.name} <em>&amp;</em> {bride.name}</figcaption>
      </figure>
    </div>
    <KnotDivider reveal="fade-up" duration={1000} delay={800}/>
    <time className="eh-hero-date" dateTime={config.weddingDate||undefined} {...motionProps({reveal:"fade-up",duration:1000})}>{formatDate(config.weddingDate,locale)}</time>
    {hashtag&&<p className="eh-hashtag" {...motionProps({reveal:"fade-up",duration:2500,delay:500})}>{hashtag}</p>}
  </div>;
}
