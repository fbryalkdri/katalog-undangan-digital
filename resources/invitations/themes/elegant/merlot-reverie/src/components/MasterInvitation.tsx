import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import SectionScrollEngine from '../../../../../_shared/components/SectionScrollEngine';
import AudioProvider from '../../../../../_shared/components/InvitationAudio';
import type {Appearance} from '../../../../../_shared/lib/useContohRenderer';
import manifest from '../../template.manifest.json';
import type {InvitationConfig,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {journeyRun} from '../lib/journey';
import {accentInk,appearanceVariables,safeUrl,visibleConfig,visibleSections} from '../lib/presentation.mjs';
import {useCamera} from '../lib/useCamera';
import {useMerlotMotion} from '../lib/useMerlotMotion';
import {StageContext} from './Journey';
import RenderSection from './RenderSection';

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const root=useRef<HTMLElement>(null),locale=config.locale;
  const content=visibleConfig(config) as InvitationConfig,t=getCopy(locale),video=config.entitlements.video?safeUrl(videoUrl,true):'';
  const ids:string[]=visibleSections(content,video),reader={...content,sections:{order:ids,enabled:Object.fromEntries(ids.map(id=>[id,true]))}};
  const custom=config.entitlements.customStyle,variables=(custom?appearanceVariables(style):{}) as Record<string,string>;
  variables['--accent-ink']=accentInk(variables['--accent']||'#6E1230');
  const animation=style?.animation!==false,ambient=custom&&mode!=='private'&&animation&&style?.decorations!==false;
  // The camera needs a browser and a reader who welcomes motion; everybody else gets the stations as a plain page.
  const [camera,setCamera]=useState(false),[stage,setStage]=useState<HTMLElement|null>(null),run=journeyRun(ids);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)'),update=()=>setCamera(animation&&!media.matches&&run.length>0&&typeof ResizeObserver!=='undefined');
    update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);
  },[animation,run.length]);
  const signature=JSON.stringify([ids,camera,content.greeting,content.couple,content.events,content.weddingDate,content.coverTitle]);
  useCamera(camera?stage:null,signature);
  useMerlotMotion(root,animation,JSON.stringify([ids,config.sectionPhotos,config.loveStory,camera]));
  const journey=useMemo(()=>({stage,run,camera,setStage}),[stage,run.join(),camera]);
  return <AudioProvider music={content.music}><StageContext.Provider value={journey}><main ref={root} className="mr-master master-shell" data-motion-authored lang={locale} style={variables as CSSProperties} data-mode={mode} data-premium={custom?'true':'false'} data-animation={animation?'on':'off'} data-ambient={ambient?'on':'off'} data-camera={camera?'on':'off'}>
    <SectionScrollEngine manifest={{...manifest,slides:manifest.slides.map(slide=>({...slide,title:t[slide.id as keyof typeof t]||slide.title}))}} config={reader} videoUrl={video&&ids.includes('video')?video:null} animation={false} labels={{navigation:t.cover,open:t.cover,opening:t.waiting,previous:locale==='en'?'Previous':'Sebelumnya',next:locale==='en'?'Next':'Berikutnya',select:locale==='en'?'Choose section':'Pilih bagian',progress:t.progress,empty:t.error}} renderSlide={slide=><RenderSection id={slide.id} config={content} locale={locale} mode={mode} guest={guest} videoUrl={video} submitResponse={submitResponse}/>}/>
  </main></StageContext.Provider></AudioProvider>;
}
