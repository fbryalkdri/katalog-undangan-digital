import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Station,nameSize,type Leaf} from '../Stationery';

const leaves:Leaf[]=[['mr-wash-corner',44,-14,82,0],['mr-wash-wide',-40,70,130,-4],['mr-sprig-gold',62,2,34,196],['mr-bouquet',-26,70,72,-4],['mr-flecks',62,70,34,0],['mr-spray-blush',-12,-6,28,14]];
/** Where the camera comes down after the opening: the two names, alone on the paper. */
export default function CoverSection({couple,weddingDate,title,locale='id',premium=true}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;locale?:Locale;premium?:boolean}){
  const day=new Date(weddingDate),weekday=Number.isNaN(day.getTime())?'':`${new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone:'Asia/Jakarta',weekday:'long'}).format(day)}, `;
  return <Station kind="cover" leaves={leaves} premium={premium}>
    <p className="mr-cover-title" data-mr-in="text">{title||getCopy(locale).cover}</p>
    <h1 className="mr-script mr-names" style={nameSize(couple.bride.name,couple.groom.name)} data-mr-in="text"><span>{couple.bride.name}</span> <i>&amp;</i> <span>{couple.groom.name}</span></h1>
    <p className="mr-cover-date" data-mr-in="text">{weekday}{formatDate(weddingDate,locale)}</p>
  </Station>;
}
