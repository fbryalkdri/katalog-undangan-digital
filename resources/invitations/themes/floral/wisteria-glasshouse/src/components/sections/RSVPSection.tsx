import {useRef,useState,type FormEvent} from 'react';
import type {Locale,Mode,ResponseData} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Ornament,PaperCard,Plant,Script,adorn,reveal} from '../Stationery';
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
  return <div className="wg-sec wg-rsvp" data-wg-group>
    <div className="wg-wisteria-head">
      <Plant name="wg-wisteria-sprig" className="wg-head-sprig wg-head-sprig-left" origin="50% 0%" motion={adorn('fall')}/>
      <Plant name="wg-wisteria-sprig" className="wg-head-sprig wg-head-sprig-right" origin="50% 0%" mirror beat={2} motion={adorn('fall')}/>
      <Script>{t.rsvp}</Script>
    </div>
    <Plant name="wg-hydrangea-cluster" className="wg-rsvp-cluster" origin="100% 100%" motion={adorn('from-bottom-right')}/>
    <PaperCard className="wg-rsvp-card" motion={reveal('rise')}>
      <p className="wg-lede">{t.rsvpIntro}</p>
      <div className="wg-card">{mode!=='public'&&<p className="wg-note">{mode==='catalog'?t.demoForm:t.privateForm}</p>}{deadline&&/^\d{4}-\d{2}-\d{2}$/.test(deadline)&&<p className="wg-note wg-deadline">{locale==='en'?'Kindly reply by':'Mohon konfirmasi sebelum'} <time dateTime={deadline}>{formatDate(deadline+'T12:00:00+07:00',locale)}</time></p>}<form onSubmit={submit} aria-busy={status==='pending'} data-slide-interactive><fieldset disabled={status==='pending'||status==='saved'}><label htmlFor="wg-rsvp-name">{t.name}</label><input id="wg-rsvp-name" autoComplete="name" name="name" value={name} required maxLength={100} onChange={event=>setName(event.target.value)}/><fieldset className="wg-attendance"><legend>{t.attendance}</legend>{(['yes','no'] as const).map(value=><label key={value}><input type="radio" name="attendance" value={value} checked={attendance===value} onChange={()=>setAttendance(value)}/><span>{value==='yes'?t.yes:t.no}</span></label>)}</fieldset>{attendance==='yes'&&<><label htmlFor="wg-rsvp-guests">{t.guests}</label><input id="wg-rsvp-guests" type="number" name="guests" min={1} max={10} value={guests} required onChange={event=>setGuests(Number(event.target.value))}/></>}<label htmlFor="wg-rsvp-message">{t.message}</label><textarea id="wg-rsvp-message" rows={4} name="message" maxLength={1000} value={message} onChange={event=>setMessage(event.target.value)}/><button className="wg-button wg-button-wide" type="submit" disabled={mode==='private'}>{status==='pending'?t.sending:t.send}</button></fieldset><p className="wg-feedback" role={status==='error'?'alert':'status'}>{feedback}</p></form></div>
    </PaperCard>
  </div>;
}
