import InvitationVideo from '../../../../../_shared/components/InvitationVideo';
import {useEffect,useRef,useState} from 'react';
import type {Locale} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {safeUrl} from '../lib/presentation.mjs';

export function Film({src,poster,locale}:{src?:string|null;poster?:string;locale:Locale}){
  const video=useRef<HTMLVideoElement>(null),[failed,setFailed]=useState(false),[cover,setCover]=useState(false),t=getCopy(locale),url=safeUrl(src,true);
  useEffect(()=>{const node=video.current;if(!node)return;setFailed(false);setCover(true);
    const pause=()=>{if(document.hidden)node.pause();};
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{if(!entries.some(entry=>entry.isIntersecting))node.pause();},{root:node.closest('[data-scroll-reader]'),threshold:.05});
    observer?.observe(node);document.addEventListener('visibilitychange',pause);
    return()=>{node.pause();document.dispatchEvent(new CustomEvent('invitation-video-stop'));observer?.disconnect();document.removeEventListener('visibilitychange',pause);};
  },[url]);
  if(!url)return null;
  const stop=()=>document.dispatchEvent(new CustomEvent('invitation-video-stop'));
  return <div className="pm-film"><InvitationVideo key={url} ref={video} src={url} poster={safeUrl(poster,true)||undefined} controls={!cover} playsInline preload="metadata" aria-label={t.video} onPlay={()=>{setCover(false);document.dispatchEvent(new CustomEvent('invitation-video-play'));}} onPause={stop} onEnded={stop} onError={()=>{setFailed(true);setCover(false);stop();}}/>{cover&&!failed&&<button type="button" className="pm-film-play" aria-label={locale==='en'?'Play the film':'Putar film'} onClick={()=>{void video.current?.play().catch(()=>setCover(false));}}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg></button>}{failed&&<div role="alert"><p>{t.filmError}</p><button type="button" className="pm-text-button" onClick={()=>{setFailed(false);video.current?.load();}}>{t.reload}</button></div>}</div>;
}
