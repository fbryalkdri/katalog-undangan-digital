/**
 * The walk, told in two photographs: the courtyard at night and the hall inside. The guest only ever comes closer;
 * through the doorway the courtyard grows past the lens while the hall appears. `x` is a small step aside in percent.
 */
export type View={court:number;hall:number;x:number;inside:number};
/** Seconds one flight takes; the way through the door takes its time. */
export const STROLL=2,ENTRY=3.6;

const ease=(value:number)=>{const v=Math.min(1,Math.max(0,value));return v*v*v*(v*(v*6-15)+10);};
const mix=(from:number,to:number,t:number)=>from+(to-from)*t;
/** How close the hall is at each stop, and the step aside for the two portraits. */
const HALL:Record<string,[number,number]>={bride:[1.05,1.6],groom:[1.05,-1.6],date:[1.1,0],akad:[1.17,1.6],resepsi:[1.17,-1.6]};

/** Where the guest stands at each stop. Further cards of a long greeting or verse are read a few steps on. */
export function posesOf(kinds:string[]):View[]{
  const reading=kinds.filter(kind=>kind==='greeting'||kind==='quote').length;let step=0;
  return kinds.map(kind=>{
    const hall=HALL[kind];if(hall)return {court:3,hall:hall[0],x:hall[1],inside:1};
    return {court:kind==='cover'?1.06:1.14+.22*(++step/reading),hall:1,x:0,inside:0};
  });
}
export const enters=(a:View,b:View)=>a.inside!==b.inside;
/** The way between two stops, `f` 0→1. The way back is the same way. */
export function between(a:View,b:View,f:number):View{
  const t=ease(f),inside=enters(a,b)?ease((mix(a.inside,b.inside,f)-.3)/.45):a.inside;
  return {court:mix(a.court,b.court,t),hall:mix(a.hall,b.hall,t),x:mix(a.x,b.x,t),inside};
}
