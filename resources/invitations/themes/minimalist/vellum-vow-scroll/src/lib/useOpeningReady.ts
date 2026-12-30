import {useEffect,useState} from "react";
/** Saved previews bypass the outer envelope; public entrances wait for its handoff. */
export function useOpeningReady(){
 const read=()=>typeof document==="undefined"||document.documentElement.dataset.contohOpening!=="closed";
 const [ready,setReady]=useState(read);
 useEffect(()=>{const update=()=>setReady(read());const observer=typeof MutationObserver==="undefined"?null:new MutationObserver(update);observer?.observe(document.documentElement,{attributes:true,attributeFilter:["data-contoh-opening"]});update();return()=>observer?.disconnect();},[]);
 return ready;
}
