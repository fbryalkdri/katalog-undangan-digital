import {useEffect,useRef,type CSSProperties} from 'react';
import SectionScrollEngine from '../../../../../_shared/components/SectionScrollEngine';
import {usePrintPile} from '../../../../../_shared/lib/usePrintPile';
import type {Appearance} from '../../../../../_shared/lib/useContohRenderer';
import manifest from '../../template.manifest.json';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {accentInk,appearanceVariables,asset,safeUrl,visibleConfig,visibleSections} from '../lib/presentation.mjs';
import {motionAllowed,useDoodleMotion} from '../lib/useDoodleMotion';
import AudioProvider,{useAudio} from './AudioProvider';
import RenderSection from './RenderSection';
import {Confetti,burstConfetti} from './Stationery';

/** A small record in the corner that spins while the song plays; tapping it pauses or resumes. */
function MiniRecord({locale}:{locale:Locale}){
  const control=useAudio(),t=getCopy(locale);
  if(!control?.available)return null;
  return <button type="button" className="cg-mini-record" data-playing={control.playing} aria-pressed={control.playing} aria-label={control.playing?t.musicPause:t.musicPlay} onClick={control.toggle}>
    <img src={asset('cg-vinyl')} width={1000} height={1000} alt="" decoding="async"/>
  </button>;
}

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const root=useRef<HTMLElement>(null),locale=config.locale;
  const content=visibleConfig(config) as InvitationConfig,t=getCopy(locale),video=config.entitlements.video?safeUrl(videoUrl,true):'';
  const ids:string[]=visibleSections(content,video),reader={...content,sections:{order:ids,enabled:Object.fromEntries(ids.map(id=>[id,true]))}};
  const custom=config.entitlements.customStyle,variables=(custom?appearanceVariables(style):{}) as Record<string,string>;
  variables['--accent-ink']=accentInk(variables['--accent']||'#700909');
  const animation=style?.animation!==false,ambient=custom&&mode!=='private'&&animation&&style?.decorations!==false;
  const signature=JSON.stringify([ids,config.sectionPhotos,config.loveStory,config.gallery.length]);
  useDoodleMotion(root,animation,signature);
  usePrintPile(root,animation,signature);
  /** Confetti greets the guest the moment the invitation opens (or right away when there is no opening). */
  useEffect(()=>{
    if(!motionAllowed(animation))return;
    const html=document.documentElement;let fired=false,timer=0;
    const fire=()=>{if(fired||html.dataset.contohOpening==='closed')return;fired=true;timer=window.setTimeout(()=>burstConfetti(.5,.42,110),650);};
    fire();
    const watch=new MutationObserver(fire);watch.observe(html,{attributes:true,attributeFilter:['data-contoh-opening']});
    return()=>{watch.disconnect();clearTimeout(timer);};
  },[animation]);
  return <AudioProvider music={content.music}><main ref={root} className="cg-master master-shell" data-motion-authored lang={locale} style={variables as CSSProperties} data-mode={mode} data-premium={custom?'true':'false'} data-animation={animation?'on':'off'} data-ambient={ambient?'on':'off'}>
    <div className="cg-desk" aria-hidden="true"/>
    <SectionScrollEngine manifest={{...manifest,slides:manifest.slides.map(slide=>({...slide,title:t[slide.id as keyof typeof t]||slide.title}))}} config={reader} videoUrl={video&&ids.includes('video')?video:null} animation={false} labels={{navigation:t.cover,open:t.cover,opening:t.waiting,previous:locale==='en'?'Previous':'Sebelumnya',next:locale==='en'?'Next':'Berikutnya',select:locale==='en'?'Choose section':'Pilih bagian',progress:t.progress,empty:t.error}} renderSlide={slide=><RenderSection id={slide.id} config={content} locale={locale} mode={mode} guest={guest} videoUrl={video} submitResponse={submitResponse} animated={animation} sectionIds={ids}/>}/>
    <MiniRecord locale={locale}/>
    <Confetti enabled={animation}/>
  </main></AudioProvider>;
}
