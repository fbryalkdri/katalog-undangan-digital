import {useEffect,useState,type CSSProperties} from 'react';
import ContohLogo from '../../../../../_shared/components/ContohLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {asset} from '../lib/presentation.mjs';
import JourneySection from './Journey';
import {Film} from './Media';
import Photo from './Photo';
import {Leaves,Ornament,Print,Script,nameSize,reveal} from './Stationery';
import GallerySection from './sections/GallerySection';
import RSVPSection from './sections/RSVPSection';

function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="mr-button mr-button-line" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="mr-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,premium=c.entitlements.customStyle;
  if(['cover','greeting','couple','akad','resepsi'].includes(id))return <JourneySection id={id} config={config} locale={locale}/>;
  if(id==='lovestory')return <div className="mr-sec mr-tale"><Leaves flow pieces={[['mr-bouquet-two',76,-4,44,96],['mr-wash-wide',-30,34,130,8],['mr-sprig-gold',-18,66,28,24],['mr-spray-merlot',92,74,24,-10]]}/>
    <div className="mr-pile" data-print-pile><div className="mr-pile-hold">
      <Script>{t.lovestory}</Script>
      <ol>{c.loveStory.map((chapter,index)=><li key={index}><article className="mr-snap" {...reveal('photo',1500,150)}>
        <div className="mr-snap-photo"><Photo src={chapter.image} alt={chapter.chapter} fallback="&"/></div>
        {chapter.year&&<p className="mr-year">{chapter.year}</p>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p>
      </article></li>)}</ol>
    </div></div>
  </div>;
  if(id==='dresscode'){
    const colors=c.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
    return <div className="mr-sec mr-dresscode"><Leaves flow pieces={[['mr-spray-bronze',-10,-2,28,160],['mr-wash-wide',-10,58,130,-6],['mr-sprig-gold',78,66,28,10]]}/>
      <Script>{t.dresscode}</Script>
      {(c.dressCode.theme||c.dressCode.description)&&<div className="mr-lede" {...reveal('rise',1100,150)}>{c.dressCode.theme&&<h3>{c.dressCode.theme}</h3>}{c.dressCode.description&&<p>{c.dressCode.description}</p>}</div>}
      {colors.length>0&&<div className="mr-silks" role="group" aria-label={t.palette} style={{'--count':colors.length} as CSSProperties}>{colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="mr-silk" {...reveal('card',1300,index*140)}><span className="mr-silk-cloth"><Ornament name="mr-silk"/><i style={{'--dye':color.hex,WebkitMaskImage:`url(${asset('mr-silk')})`,maskImage:`url(${asset('mr-silk')})`} as CSSProperties} aria-hidden="true"/></span><small>{color.name}</small></div>)}</div>}
      {c.dressCode.avoid.length>0&&<aside className="mr-avoid" {...reveal('rise',1100)}><h4>{t.avoid}</h4>{c.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
    </div>;
  }
  if(id==='rundown')return <div className="mr-sec mr-rundown"><Leaves flow pieces={[['mr-bouquet',74,-9,50,100],['mr-wash-tall',-14,20,52,-4],['mr-spray-blush',80,58,26,-8]]}/>
    <Script>{t.rundown}</Script>
    <div className="mr-thread" data-mr-scrub><span className="mr-thread-line" aria-hidden="true"/><span className="mr-thread-petal" aria-hidden="true"><Ornament name="mr-petal"/></span>
      {(['akad','resepsi'] as const).map(group=>c.rundown[group].length>0&&<section key={group}><h3 {...reveal('rise',1100)}>{c.events[group].title||t[group]}</h3><ol>{c.rundown[group].map((item,index)=><li key={index} data-moment="ahead"><time>{item.time}</time><span>{item.title}</span></li>)}</ol></section>)}
    </div>
  </div>;
  if(id==='gallery')return <GallerySection photos={config.gallery} locale={locale}/>;
  if(id==='video')return <div className="mr-sec mr-video"><Leaves flow pieces={[['mr-wash-corner',52,-9,74,0],['mr-bouquet-two',-24,62,58,20],['mr-flecks',70,72,28,20]]}/>
    <Script>{t.video}</Script><p className="mr-lede" {...reveal('rise',1100,200)}>{t.footage}</p>
    <div className="mr-footage" {...reveal('photo',1500,150)}><Ornament name="mr-clip" className="mr-clip"/><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></div>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={premium?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="mr-sec mr-gift"><Leaves flow pieces={[['mr-wash-wide',-20,8,140,6],['mr-spray-merlot',82,-3,26,-12],['mr-sprig-gold',-12,60,30,30]]}/>
    <Script>{t.gift}</Script><Ornament name="mr-parcel" className="mr-parcel" motion={reveal('photo',1500,100)}/>
    <p className="mr-lede" {...reveal('rise',1100,200)}>{t.giftIntro}</p>
    <div className="mr-presents">{c.bankAccounts.map((account,index)=><article className="mr-card mr-present" key={index} {...reveal('card',1200,index*120)}><h3>{account.bank}</h3><p className="mr-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}
      {c.giftShipping&&<article className="mr-card mr-present" {...reveal('card',1200,120)}><h3>{t.shipping}</h3><p><strong>{c.giftShipping.recipient}</strong></p><p className="mr-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="mr-note">{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}</div>
    {mode==='catalog'&&<p className="mr-note mr-gift-note">{t.demoGift}</p>}
  </div>;
  if(id==='turut')return <div className="mr-sec mr-inviting"><Leaves flow pieces={[['mr-spray-blush',-8,-6,26,12],['mr-wash-tall',64,-10,54,6],['mr-spray-bronze',88,74,26,-150]]}/><Script>{t.turut}</Script>{c.turutMengundang.map((person,index)=><div className="mr-family" {...reveal('rise',1100,index*110)} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}</div>;
  if(id==='closing'){
    const photo=c.gallery[0];
    return <div className="mr-sec mr-closing"><Leaves flow pieces={[['mr-wash-corner',42,-8,80,0],['mr-sprig-gold',80,20,28,200],['mr-spray-merlot',-14,-5,26,12]]}/>
      <Script>{c.closing.heading}</Script>
      <p className="mr-lede mr-prose" {...reveal('rise',1200,200)}>{c.closing.text}</p>
      {photo&&<div className="mr-closing-print" {...reveal('photo',1600,150)}><Print src={photo.src} alt={photo.alt||`${couple.bride.name} & ${couple.groom.name}`} fallback="&"/></div>}
      <p className="mr-signoff" {...reveal('rise',1100)}>{locale==='en'?'With love,':'Dengan cinta,'}</p>
      <div style={nameSize(couple.bride.name,couple.groom.name)}><p className="mr-script mr-names" {...reveal('write',2200,150)}><span>{couple.bride.name}</span> <i>&amp;</i> <span>{couple.groom.name}</span></p></div>
      {(couple.hashtag||c.closing.source)&&<p className="mr-hashtag" {...reveal('rise',1100,200)}>{couple.hashtag||c.closing.source}</p>}
      <Ornament name="mr-bed" className="mr-bed" motion={reveal('fade',1600)}/>
      <footer className="mr-brand" aria-label="Contoh Digital"><ContohLogo/></footer>
    </div>;
  }
  return null;
}
