import {useEffect,useRef,useState,type CSSProperties} from 'react';
import type {Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';
import {burstConfetti,reveal} from '../Stationery';

type Card={key:string;photo:number};
/** At most six pairs (a 3×4 board); at least two photographs are needed for a game at all. */
export const MAX_PAIRS=6;
export const canPlay=(count:number)=>count>=2;

/** Two cards per photograph, shuffled with Fisher–Yates. */
export function deal(pairs:number,random:()=>number=Math.random):Card[]{
  const cards=Array.from({length:pairs*2},(_,index)=>({key:`${Math.floor(index/2)}-${index%2}`,photo:Math.floor(index/2)}));
  for(let index=cards.length-1;index>0;index--){const swap=Math.floor(random()*(index+1));[cards[index],cards[swap]]=[cards[swap],cards[index]];}
  return cards;
}

/**
 * The reference's memory game with the couple's own photographs: blush cards with a red heart flip
 * over two at a time; a pair stays face up, a miss turns back after a moment. Finding every pair
 * throws confetti and congratulates the guest. Every card is a button that names its state, and
 * matches and misses are announced.
 */
export default function MemoryGame({photos,locale,fallback,openPhoto}:{photos:{src:string;alt:string}[];locale:Locale;fallback:string;openPhoto:(index:number,trigger:HTMLButtonElement)=>void}){
  const t=getCopy(locale),pairs=Math.min(MAX_PAIRS,photos.length);
  const [cards,setCards]=useState<Card[]>(()=>deal(pairs)),[open,setOpen]=useState<number[]>([]),[matched,setMatched]=useState<Set<number>>(()=>new Set());
  const [moves,setMoves]=useState(0),[message,setMessage]=useState(''),timer=useRef(0),board=useRef<HTMLDivElement>(null);
  const won=matched.size===pairs;
  useEffect(()=>{setCards(deal(pairs));setOpen([]);setMatched(new Set());setMoves(0);setMessage('');},[pairs]);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  function flip(index:number){
    const card=cards[index];
    if(!card||open.length>=2||open.includes(index)||matched.has(card.photo))return;
    const next=[...open,index];setOpen(next);
    if(next.length<2)return;
    setMoves(count=>count+1);
    const [first,second]=next.map(position=>cards[position]);
    if(first.photo===second.photo){
      const found=new Set(matched).add(first.photo);setMatched(found);setOpen([]);
      if(found.size===pairs){setMessage(t.gameWin);const rect=board.current?.getBoundingClientRect();burstConfetti(.5,rect?Math.max(.15,Math.min(.8,(rect.top+rect.height/2)/innerHeight)):.5,120);}
      else setMessage(t.gameMatch);
    }else{setMessage(t.gameMiss);timer.current=window.setTimeout(()=>setOpen([]),950);}
  }
  function again(){clearTimeout(timer.current);setCards(deal(pairs));setOpen([]);setMatched(new Set());setMoves(0);setMessage('');}
  return <div className="cg-memory" data-won={won}>
    <p className="cg-memory-score" {...reveal('rise')}><span>{t.gameMoves}: <strong>{moves}</strong></span><span>{t.gamePairs}: <strong>{matched.size}/{pairs}</strong></span></p>
    <div className="cg-memory-board" ref={board} data-pairs={pairs} role="group" aria-label={t.galleryIntro}>
      {cards.map((card,index)=>{const faceUp=open.includes(index)||matched.has(card.photo),done=matched.has(card.photo);
        return <button type="button" key={card.key} className="cg-tile" data-face={faceUp?'up':'down'} data-matched={done} style={{'--cg-tile':index} as CSSProperties} {...reveal('toss')}
          aria-label={`${t.gameCard} ${index+1}, ${done?t.gameMatched:faceUp?(photos[card.photo].alt||`${t.photo} ${card.photo+1}`):t.gameClosed}`} aria-disabled={done||undefined} onClick={()=>flip(index)}>
          <span className="cg-tile-inner">
            <span className="cg-tile-back" aria-hidden="true"><svg viewBox="0 0 40 36"><path d="M20 33C8 24 2.5 17.5 3 10.5 3.6 4.3 9.8 1.6 14.6 4c2.4 1.2 4 3 5.4 5.4C21.5 7 23.1 5.2 25.5 4c4.8-2.4 11 .3 11.6 6.5.5 7-5 13.5-17.1 22.5z"/></svg></span>
            <span className="cg-tile-face"><Photo src={photos[card.photo].src} alt="" fallback={fallback}/></span>
          </span>
        </button>;})}
    </div>
    <p className="cg-memory-message" role="status" aria-live="polite">{message}</p>
    <div className="cg-actions">
      <button type="button" className="cg-button cg-button-line" onClick={again}>{t.gameAgain}</button>
      <button type="button" className="cg-button cg-button-line" onClick={event=>openPhoto(0,event.currentTarget)}>{t.allPhotos}</button>
    </div>
  </div>;
}
