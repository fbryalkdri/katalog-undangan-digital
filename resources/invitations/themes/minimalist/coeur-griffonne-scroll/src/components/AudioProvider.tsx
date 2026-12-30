import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {safeUrl} from '../lib/presentation.mjs';

type Music={src:string;file:string;title?:string;artist?:string};
type AudioControl={playing:boolean;failed:boolean;available:boolean;volume:number;toggle:()=>void;louder:()=>void;quieter:()=>void};
const Context=createContext<AudioControl|null>(null);
export const useAudio=()=>useContext(Context);

/** Volume steps of the record player's +/− buttons. */
export const VOLUME_STEPS=[0,.2,.4,.6,.8,1] as const;

/**
 * The invitation's one audio element, shared by the record player and the small floating record.
 * Starts when the guest opens the invitation, pauses for the film and when the tab is hidden.
 * Unlike the shared provider it also keeps a volume, which the record player steps up and down.
 */
export default function AudioProvider({music,children}:{music:Music;children:ReactNode}){
  const audio=useRef<HTMLAudioElement>(null),[playing,setPlaying]=useState(false),[failed,setFailed]=useState(false),[volume,setVolume]=useState(4);
  const url=safeUrl(music.src||music.file,true);
  async function play(){const node=audio.current;if(!node||!url)return;try{setFailed(false);await node.play();}catch{setPlaying(false);setFailed(true);}}
  useEffect(()=>{
    const node=audio.current;if(!node)return;setPlaying(false);setFailed(false);node.load();
    const pause=()=>node.pause(),hide=()=>{if(document.hidden)pause();},open=()=>{void play();};
    document.addEventListener('invitation-open',open);document.addEventListener('invitation-video-play',pause);document.addEventListener('visibilitychange',hide);
    return()=>{node.pause();document.removeEventListener('invitation-open',open);document.removeEventListener('invitation-video-play',pause);document.removeEventListener('visibilitychange',hide);};
  },[url]);
  useEffect(()=>{if(audio.current)audio.current.volume=VOLUME_STEPS[volume];},[volume,url]);
  const control:AudioControl={playing,failed,available:!!url,volume,
    toggle:()=>{if(playing)audio.current?.pause();else void play();},
    louder:()=>setVolume(step=>Math.min(VOLUME_STEPS.length-1,step+1)),
    quieter:()=>setVolume(step=>Math.max(0,step-1))};
  return <Context.Provider value={control}>{url&&<audio ref={audio} src={url} loop preload="metadata" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>{setPlaying(false);setFailed(true);}}/>}{children}</Context.Provider>;
}
