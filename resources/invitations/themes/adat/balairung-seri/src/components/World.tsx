import {asset} from '../lib/presentation.mjs';

/** The two photographs the guest walks through; the camera brings them closer. Wide screens get their own framing. */
export default function World(){
  return <>{(['court','hall'] as const).map(room=><picture key={room} className={`bs-room bs-room-${room}`} aria-hidden="true">
    <source media="(min-aspect-ratio:1/1)" srcSet={asset(`bs-${room}-wide`)}/><img src={asset(`bs-${room}`)} alt="" decoding="async" draggable={false}/>
  </picture>)}<i className="bs-dusk" aria-hidden="true"/></>;
}
