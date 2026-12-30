import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Seal, FramedPhoto } from "../Ornaments";
import ContohLogo from "../../../../../../_shared/components/ContohLogo";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="vv-closing">{config.gallery.length>0&&<div className="vv-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="vv-section-inner vv-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="vv-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="vv-closing-source">{config.closing.source}</p>}
    </div><footer className="elegant-brand-footer" lang={locale} aria-label="Contoh Digital"><ContohLogo size={48} className="elegant-brand-logo"/></footer>
  </div>;
}
