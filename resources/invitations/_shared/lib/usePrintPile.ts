import {useEffect,type RefObject} from 'react';

/** How far print `index` has come down on the pile. `travel` counts prints; each one lands early and then rests, so it can be read. */
export const landingOf=(travel:number,index:number)=>index<1?1:1-(1-Math.min(1,Math.max(0,(travel-index+1)/.65)))**3;

/**
 * The story is a pile of prints: the pile stays put while the page scrolls, and every stretch of scroll lays the next
 * print on top. Markup: `[data-print-pile]` > the part that stays put > … `li` per print. A pile taller than the screen could not be read to its end, so it stays a plain column.
 */
export function usePrintPile(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useEffect(()=>{
    const pane=root.current?.querySelector<HTMLElement>('[data-scroll-reader]'),pile=pane?.querySelector<HTMLElement>('[data-print-pile]');
    const hold=pile?.firstElementChild as HTMLElement|undefined,prints=[...pile?.querySelectorAll<HTMLElement>('li')??[]];
    if(!pane||!pile||!hold||prints.length<2||!enabled||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    let frame=0,at=-1,step=1,pin=0,view=0;
    const clear=()=>{pile.dataset.printPile='';pile.style.height=hold.style.top='';prints.forEach(print=>{print.style.transform='';});};
    const draw=()=>{
      frame=0;if(pile.dataset.printPile!=='on')return;
      const goal=Math.min(prints.length-1,Math.max(0,(pane.getBoundingClientRect().top+pin-pile.getBoundingClientRect().top)/step));
      at=at<0||Math.abs(goal-at)<.002?goal:at+(goal-at)*.24;
      prints.forEach((print,index)=>{const air=1-landingOf(at,index);print.style.transform=air?`translate3d(0,${(air*view).toFixed(1)}px,0) rotate(${(air*(index%2?16:-16)).toFixed(2)}deg) scale(${(1+air*.08).toFixed(4)})`:'';});
      if(at!==goal)schedule();
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw);};
    const measure=()=>{
      pile.dataset.printPile='on';view=pane.clientHeight;const height=hold.offsetHeight;
      if(height>view-16){clear();return;}
      pin=(view-height)/2;step=view*.9;hold.style.top=`${pin}px`;pile.style.height=`${height+step*(prints.length-1)}px`;draw();
    };
    pane.addEventListener('scroll',schedule,{passive:true});const observer=new ResizeObserver(measure);observer.observe(pane);observer.observe(hold);measure();
    return()=>{pane.removeEventListener('scroll',schedule);observer.disconnect();cancelAnimationFrame(frame);clear();};
  },[root,enabled,signature]);
}
