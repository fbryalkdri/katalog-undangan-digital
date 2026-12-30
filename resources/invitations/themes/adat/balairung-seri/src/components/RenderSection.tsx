import {useEffect,useState,type CSSProperties} from 'react';
import ContohLogo from '../../../../../_shared/components/ContohLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {asset} from '../lib/presentation.mjs';
import JourneySection from './Journey';
import {Film} from './Media';
import {Ornament,Print,Title,nameSize,reveal} from './Stationery';
import GallerySection from './sections/GallerySection';
import RSVPSection from './sections/RSVPSection';

function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="bs-button bs-button-line" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="bs-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,premium=c.entitlements.customStyle;
  if(['cover','greeting','couple','akad','resepsi'].includes(id))return <JourneySection id={id} config={config} locale={locale}/>;
  if(id==='lovestory')return <div className="bs-sec bs-tale"><Ornament name="bs-border" className="bs-hem"/><Title>{t.lovestory}</Title>
    <ol data-bs-scrub>{c.loveStory.map((chapter,index)=><li key={index} data-moment="ahead">
      <div className="bs-chapter">{chapter.year&&<p className="bs-year">{chapter.year}</p>}<h3>{chapter.chapter}</h3>{chapter.image&&<Print src={chapter.image} alt={chapter.chapter} fallback=""/>}<p>{chapter.description}</p></div>
    </li>)}</ol>
  </div>;
  if(id==='dresscode'){
    const colors=c.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
    return <div className="bs-sec bs-dresscode"><Title>{t.dresscode}</Title>
      {(c.dressCode.theme||c.dressCode.description)&&<div className="bs-lede" {...reveal('rise',1100,150)}>{c.dressCode.theme&&<h3>{c.dressCode.theme}</h3>}{c.dressCode.description&&<p>{c.dressCode.description}</p>}</div>}
      {colors.length>0&&<div className="bs-cloths" role="group" aria-label={t.palette} style={{'--count':colors.length} as CSSProperties}>{colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="bs-cloth" {...reveal('rise',1300,index*140)}><span className="bs-cloth-art"><Ornament name="bs-cloth"/><i style={{'--dye':color.hex,WebkitMaskImage:`url(${asset('bs-cloth')})`,maskImage:`url(${asset('bs-cloth')})`} as CSSProperties} aria-hidden="true"/></span><small>{color.name}</small></div>)}</div>}
      {c.dressCode.avoid.length>0&&<aside className="bs-avoid" {...reveal('rise',1100)}><h4>{t.avoid}</h4>{c.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
    </div>;
  }
  if(id==='rundown')return <div className="bs-sec bs-rundown"><Title>{t.rundown}</Title>
    <div className="bs-order" data-bs-scrub>
      {(['akad','resepsi'] as const).map(group=>c.rundown[group].length>0&&<section key={group}><h3 {...reveal('rise',1100)}>{c.events[group].title||t[group]}</h3><ol>{c.rundown[group].map((item,index)=><li key={index} data-moment="ahead"><time>{item.time}</time><span>{item.title}</span></li>)}</ol></section>)}
    </div>
  </div>;
  if(id==='gallery')return <GallerySection photos={config.gallery} locale={locale}/>;
  if(id==='video')return <div className="bs-sec bs-video"><Title>{t.video}</Title><p className="bs-lede" {...reveal('rise',1100,200)}>{t.footage}</p>
    <div className="bs-footage" {...reveal('photo',1500,150)}><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></div>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={premium?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="bs-sec bs-gift"><Title>{t.gift}</Title><Ornament name="bs-tepak" className="bs-tepak" motion={reveal('photo',1500,100)}/>
    <p className="bs-lede" {...reveal('rise',1100,200)}>{t.giftIntro}</p>
    <div className="bs-presents">{c.bankAccounts.map((account,index)=><article className="bs-card bs-present" key={index} {...reveal('rise',1200,index*120)}><h3>{account.bank}</h3><p className="bs-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}
      {c.giftShipping&&<article className="bs-card bs-present" {...reveal('rise',1200,120)}><h3>{t.shipping}</h3><p><strong>{c.giftShipping.recipient}</strong></p><p className="bs-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="bs-note">{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}</div>
    {mode==='catalog'&&<p className="bs-note bs-gift-note">{t.demoGift}</p>}
  </div>;
  if(id==='turut')return <div className="bs-sec bs-inviting"><Title>{t.turut}</Title>{c.turutMengundang.map((person,index)=><div className="bs-family" {...reveal('rise',1100,index*110)} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}</div>;
  if(id==='closing'){
    const photo=c.gallery[0];
    return <div className="bs-sec bs-closing"><Ornament name="bs-border" className="bs-hem"/><Title>{c.closing.heading}</Title>
      <p className="bs-lede bs-prose" {...reveal('rise',1200,200)}>{c.closing.text}</p>
      {photo&&<div className="bs-closing-print" {...reveal('photo',1600,150)}><Print src={photo.src} alt={photo.alt||`${couple.bride.name} & ${couple.groom.name}`} fallback="&"/></div>}
      <p className="bs-signoff" {...reveal('rise',1100)}>{locale==='en'?'With love,':'Dengan cinta,'}</p>
      <div style={nameSize(couple.bride.name,couple.groom.name)}><p className="bs-title bs-names" {...reveal('write',2200,150)}><span>{couple.bride.name}</span> <i>&amp;</i> <span>{couple.groom.name}</span></p></div>
      {(couple.hashtag||c.closing.source)&&<p className="bs-hashtag" {...reveal('rise',1100,200)}>{couple.hashtag||c.closing.source}</p>}
      <footer className="bs-brand" aria-label="Contoh Digital"><ContohLogo/></footer>
    </div>;
  }
  return null;
}
