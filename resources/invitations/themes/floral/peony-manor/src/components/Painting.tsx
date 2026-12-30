import type {ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import type {Breeze,Stream} from '../lib/breeze';
import {Birds,Living,Ornament,Plant} from './Stationery';

/**
 * The film's fixed pictures. One sky with drifting clouds, a garland in either upper corner and a bed of living
 * flowers stay put; only the garden between them changes. Each garden is built from its own planes, and they come in
 * one after another whenever its shot begins (`data-show=on`), so no scene is ever simply there.
 *
 *   manor  — the end of the cover's camera move: the house and fountain, still coming nearer   (greeting, farewell)
 *   grove  — a misty tree on the left, a full one on the right, open sky                        (save the date)
 *   dell   — the same pair, the other way round
 *   park   — a row of trees behind the fountain                                                 (venue, film)
 *   arbour — the garden with its bridge, pond, swans and gazebo
 *   gate   — the pale house behind the closed gate, which opens once a reply has been sent      (reply)
 */
export const PAINTINGS=['manor','grove','dell','park','arbour','gate'] as const;
export type PaintingKind=typeof PAINTINGS[number];

/* The fountain's water, in the pixels of the 900 × 591 painting; each fall has its mirror image. */
const falls:Stream[]=[
  {from:[440,60],bend:[366,24],to:[349,148],width:7},{from:[440,62],bend:[394,40],to:[381,150],width:5},
  {from:[292,164],bend:[266,182],to:[262,326],width:11,ring:44},{from:[304,168],bend:[289,192],to:[284,343],width:10,ring:52},{from:[351,176],bend:[350,230],to:[350,312],width:3.5,ring:22},
];
const mirror=([x,y]:[number,number]):[number,number]=>[901-x,y];
const fountain:Breeze={wind:.0035,pool:{x:130,y:120,width:640,height:262},streams:[...falls,...falls.map(fall=>({...fall,from:mirror(fall.from),bend:mirror(fall.bend),to:mirror(fall.to)}))]};
const pond:Breeze={wind:.0042,pool:{x:370,y:598,width:630,height:165}};

function View({kind}:{kind:PaintingKind}):ReactNode{
  if(kind==='manor')return <>
    <Ornament name="pm-manor" className="pm-stage-manor" eager/>
    <Living name="pm-garden" className="pm-stage-garden" breeze={{wind:.0026}}/>
    <Plant name="pm-tree" className="pm-stage-tree pm-stage-tree-left" beat={1} eager living/>
    <Plant name="pm-tree" className="pm-stage-tree pm-stage-tree-right" beat={3} eager living/>
    <Living name="pm-fountain-dry" className="pm-stage-fountain" breeze={fountain}/>
  </>;
  if(kind==='park')return <>
    <Living name="pm-treeline" className="pm-view-treeline" breeze={{wind:.0032}}/>
    <Living name="pm-fountain-dry" className="pm-view-fountain" breeze={fountain}/>
  </>;
  if(kind==='arbour')return <>
    <div className="pm-view-park"><Living name="pm-park" className="pm-view-park-art" breeze={pond}/>
      {[1,2].map(index=><span className={`pm-swan pm-swan-${index}`} key={index}><i><Ornament name="pm-swan" className="pm-swan-shade" eager/><Ornament name="pm-swan" className="pm-swan-body" eager/></i></span>)}
    </div>
  </>;
  if(kind==='gate')return <>
    <Ornament name="pm-manor" className="pm-view-manor" eager/>
    <Living name="pm-garden" className="pm-view-garden" breeze={{wind:.0026}}/>
    <Plant name="pm-tree" className="pm-view-tree pm-view-tree-left" beat={1} eager living/>
    <Plant name="pm-tree" className="pm-view-tree pm-view-tree-right" mirror beat={3} eager living/>
    <div className="pm-view-gate">
      <span className="pm-gate-leaf pm-gate-leaf-left"><Ornament name="pm-gate-leaf" eager/></span>
      <span className="pm-gate-leaf pm-gate-leaf-right"><Ornament name="pm-gate-leaf" eager/></span>
      <Ornament name="pm-gate-pillar" className="pm-gate-pillar pm-gate-pillar-left" eager/>
      <Ornament name="pm-gate-pillar" className="pm-gate-pillar pm-gate-pillar-right" eager/>
    </div>
  </>;
  return <><Plant name="pm-tree" className="pm-view-tree pm-view-tree-left" beat={1} eager living/><Plant name="pm-tree" className="pm-view-tree pm-view-tree-right" mirror beat={3} eager living/></>;
}

/** The whole picture behind the words. `useFilm` shows one garden at a time; without it the first one simply stands. */
export default function Paintings({birds}:{birds:boolean}){
  return <div className="pm-paintings" aria-hidden="true">
    <img className="pm-painting-sky" src={asset('pm-sky-clear')} width={1080} height={1890} alt="" decoding="async"/>
    <div className="pm-composition pm-heavens">
      <Ornament name="pm-cloud-left" className="pm-stage-cloud pm-stage-cloud-left" eager/>
      <Ornament name="pm-cloud-left" className="pm-stage-cloud pm-stage-cloud-right" eager/>
      <Ornament name="pm-cloud-small" className="pm-stage-cloud pm-stage-cloud-small" eager/>
      {birds&&<Birds/>}
    </div>
    <div className="pm-wash"/>
    {PAINTINGS.map((kind,index)=><div key={kind} className={`pm-painting pm-painting-${kind}`} data-pm-painting={kind} data-show={index?'off':'on'}>
      <div className="pm-composition"><div className="pm-view"><View kind={kind}/></div></div>
    </div>)}
    <div className="pm-passing">{[1,2,3].map(index=><img key={index} src={asset('pm-mist')} width={1600} height={748} alt="" decoding="async"/>)}</div>
    <div className="pm-composition pm-foot">
      <Plant name="pm-delphinium" className="pm-foot-spire pm-foot-spire-left" beat={3} eager/>
      <Plant name="pm-delphinium" className="pm-foot-spire pm-foot-spire-right" mirror beat={0} eager/>
      <Plant name="pm-peony-stem" className="pm-foot-stem pm-foot-stem-left" beat={2} eager/>
      <Plant name="pm-peony-stem" className="pm-foot-stem pm-foot-stem-right" mirror beat={1} eager/>
      <Living name="pm-peony-border" className="pm-foot-border" breeze={{wind:.0055}}/>
      <Plant name="pm-peony-cluster" className="pm-foot-cluster pm-foot-cluster-left" beat={1} eager/>
      <Plant name="pm-peony-cluster" className="pm-foot-cluster pm-foot-cluster-right" mirror beat={2} eager/>
    </div>
    <div className="pm-crown">
      <Plant name="pm-garland" className="pm-garland pm-garland-left" origin="0% 0%" beat={1} eager/>
      <Plant name="pm-garland" className="pm-garland pm-garland-right" origin="0% 0%" mirror beat={3} eager/>
    </div>
  </div>;
}

/**
 * One shot of the film: which picture stands behind it (`painting`) and the words set over it. `sky` marks shots whose
 * words belong in the open sky: the garden then sits lower when the words run long.
 */
export function Scene({painting,className='',sky=false,children}:{painting:PaintingKind;className?:string;sky?:boolean;children:ReactNode}){
  return <div className="pm-scene" data-pm-scene={painting} data-pm-sky={sky||undefined} data-pm-group>
    <div className={`pm-hold pm-sec ${sky?'pm-over-sky':'pm-over-garden'} ${className}`}><div className="pm-body">{children}</div></div>
  </div>;
}
