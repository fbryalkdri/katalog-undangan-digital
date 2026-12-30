import type {InvitationConfig,Locale} from '../../lib/config-types';
import {asset,formatDate} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Station,nameSize} from '../Stationery';

/** In front of the hall: the two names in the night sky. */
export default function CoverSection({couple,weddingDate,title,locale='id'}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;locale?:Locale}){
  const day=new Date(weddingDate),weekday=Number.isNaN(day.getTime())?'':`${new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone:'Asia/Jakarta',weekday:'long'}).format(day)}, `;
  return <Station kind="cover">
    <p className="bs-cover-title" data-bs-in="text">{title||getCopy(locale).cover}</p>
    <h1 className="bs-title bs-names" style={nameSize(couple.bride.name,couple.groom.name)} data-bs-in="text"><span>{couple.bride.name}</span> <i>&amp;</i> <span>{couple.groom.name}</span></h1>
    <p className="bs-cover-date" data-bs-in="text">{weekday}{formatDate(weddingDate,locale)}</p>
    <img className="bs-still-court" src={asset('bs-court')} alt="" aria-hidden="true"/>
  </Station>;
}
