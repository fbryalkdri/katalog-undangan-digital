import {useRef,useState,type FormEvent} from 'react';
import type {Locale,Mode,ResponseData} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Title,reveal} from '../Stationery';
import {formatDate} from '../../lib/presentation.mjs';
export default function RSVPSection({locale,mode,guest,deadline,submitResponse}:{locale:Locale;mode:Mode;guest:string;deadline?:string;submitResponse:(data:ResponseData)=>Promise<void>}){
  const t=getCopy(locale),lock=useRef(false);
  const [name,setName]=useState(guest),[attendance,setAttendance]=useState<'yes'|'no'>('yes'),[guests,setGuests]=useState(1),[message,setMessage]=useState('');
  const [status,setStatus]=useState<'idle'|'pending'|'saved'|'error'>('idle'),[feedback,setFeedback]=useState('');
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(mode==='private'||lock.current||status==='saved')return;
    if(!name.trim()||name.trim().length>100||!Number.isInteger(guests)||guests<1||guests>10||message.length>1000){setStatus('error');setFeedback(t.invalid);return;}
    lock.current=true;setStatus('pending');setFeedback('');
    try{if(mode==='catalog'){setFeedback(t.demoSaved);}else{await submitResponse({name:name.trim(),attendance,guests:attendance==='yes'?guests:1,message:message.trim()});setFeedback(t.saved);}setStatus('saved');}
    catch{setStatus('error');setFeedback(t.failed);}finally{lock.current=false;}
  }
  return <div className="bs-sec bs-rsvp"><Title>{t.rsvp}</Title><p className="bs-lede" {...reveal('rise',1100,100)}>{t.rsvpIntro}</p><div className="bs-reply"><div className="bs-card bs-reply-card" {...reveal('rise',1400,250)}>{mode!=='public'&&<p className="bs-note">{mode==='catalog'?t.demoForm:t.privateForm}</p>}{deadline&&/^\d{4}-\d{2}-\d{2}$/.test(deadline)&&<p className="bs-note bs-deadline">{locale==='en'?'Kindly reply by':'Mohon konfirmasi sebelum'} <time dateTime={deadline}>{formatDate(deadline+'T12:00:00+07:00',locale)}</time></p>}<form onSubmit={submit} aria-busy={status==='pending'} data-slide-interactive><fieldset disabled={status==='pending'||status==='saved'}><label htmlFor="bs-rsvp-name">{t.name}</label><input id="bs-rsvp-name" autoComplete="name" name="name" value={name} required maxLength={100} onChange={event=>setName(event.target.value)}/><fieldset className="bs-attendance"><legend>{t.attendance}</legend>{(['yes','no'] as const).map(value=><label key={value}><input type="radio" name="attendance" value={value} checked={attendance===value} onChange={()=>setAttendance(value)}/><span>{value==='yes'?t.yes:t.no}</span></label>)}</fieldset>{attendance==='yes'&&<><label htmlFor="bs-rsvp-guests">{t.guests}</label><input id="bs-rsvp-guests" type="number" name="guests" min={1} max={10} value={guests} required onChange={event=>setGuests(Number(event.target.value))}/></>}<label htmlFor="bs-rsvp-message">{t.message}</label><textarea id="bs-rsvp-message" rows={3} name="message" maxLength={1000} value={message} onChange={event=>setMessage(event.target.value)}/><button className="bs-button" type="submit" disabled={mode==='private'}>{status==='pending'?t.sending:t.send}</button></fieldset><p className="bs-feedback" role={status==='error'?'alert':'status'}>{feedback}</p></form></div></div></div>;
}
