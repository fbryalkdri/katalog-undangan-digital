import {useRef,useState,type FormEvent} from 'react';
import type {Locale,Mode,ResponseData} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {PaperCard,Script,Typed,reveal} from '../Stationery';
import {Scene} from '../Painting';
import {formatDate} from '../../lib/presentation.mjs';
export default function RSVPSection({locale,mode,guest,deadline,submitResponse}:{locale:Locale;mode:Mode;guest:string;deadline?:string;submitResponse:(data:ResponseData)=>Promise<void>}){
  const t=getCopy(locale),lock=useRef(false),card=useRef<HTMLDivElement>(null);
  const [name,setName]=useState(guest),[attendance,setAttendance]=useState<'yes'|'no'>('yes'),[guests,setGuests]=useState(1),[message,setMessage]=useState('');
  const [status,setStatus]=useState<'idle'|'pending'|'saved'|'error'>('idle'),[feedback,setFeedback]=useState('');
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(mode==='private'||lock.current||status==='saved')return;
    if(!name.trim()||name.trim().length>100||!Number.isInteger(guests)||guests<1||guests>10||message.length>1000){setStatus('error');setFeedback(t.invalid);return;}
    lock.current=true;setStatus('pending');setFeedback('');
    try{if(mode==='catalog'){setFeedback(t.demoSaved);}else{await submitResponse({name:name.trim(),attendance,guests:attendance==='yes'?guests:1,message:message.trim()});setFeedback(t.saved);}setStatus('saved');/* The reply opens the gate. */card.current?.closest<HTMLElement>('.pm-master')?.setAttribute('data-pm-gate','open');}
    catch{setStatus('error');setFeedback(t.failed);}finally{lock.current=false;}
  }
  return <>
    {/* The gate stands closed while the request is typed over the sky; it opens when the guest has replied. */}
    <Scene painting="gate" className="pm-rsvp-shot" sky>
    <Script>{t.rsvp}</Script>
    <Typed className="pm-rsvp-ask" text={deadline&&/^\d{4}-\d{2}-\d{2}$/.test(deadline)?`${t.rsvpAsk} ${t.rsvpBy} ${formatDate(deadline+'T12:00:00+07:00',locale)}.`:`${t.rsvpAsk}.`}/>
    </Scene>
    <Scene painting="gate" className="pm-rsvp">
    <PaperCard className="pm-rsvp-card" motion={reveal('rise')}>
      <p className="pm-lede">{t.rsvpIntro}</p>
      <div className="pm-card" ref={card} data-sent={status==='saved'||undefined}>{mode!=='public'&&<p className="pm-note">{mode==='catalog'?t.demoForm:t.privateForm}</p>}<form onSubmit={submit} aria-busy={status==='pending'} data-slide-interactive><fieldset disabled={status==='pending'||status==='saved'}><label htmlFor="pm-rsvp-name">{t.name}</label><input id="pm-rsvp-name" autoComplete="name" name="name" value={name} required maxLength={100} onChange={event=>setName(event.target.value)}/><fieldset className="pm-attendance"><legend>{t.attendance}</legend>{(['yes','no'] as const).map(value=><label key={value}><input type="radio" name="attendance" value={value} checked={attendance===value} onChange={()=>setAttendance(value)}/><span>{value==='yes'?t.yes:t.no}</span></label>)}</fieldset>{attendance==='yes'&&<><label htmlFor="pm-rsvp-guests">{t.guests}</label><div className="pm-stepper"><button type="button" aria-label={locale==='en'?'One guest fewer':'Kurangi tamu'} disabled={guests<=1} onClick={()=>setGuests(Math.max(1,guests-1))}>−</button><input id="pm-rsvp-guests" type="number" name="guests" min={1} max={10} value={guests} required onChange={event=>setGuests(Number(event.target.value))}/><button type="button" aria-label={locale==='en'?'One guest more':'Tambah tamu'} disabled={guests>=10} onClick={()=>setGuests(Math.min(10,guests+1))}>+</button></div></>}<label htmlFor="pm-rsvp-message">{t.message}</label><textarea id="pm-rsvp-message" rows={3} name="message" maxLength={1000} value={message} onChange={event=>setMessage(event.target.value)}/><button className="pm-button pm-button-wide" type="submit" disabled={mode==='private'}>{status==='pending'?t.sending:t.send}</button></fieldset><p className="pm-feedback" role={status==='error'?'alert':'status'}>{feedback}</p></form></div>
    </PaperCard>
    </Scene>
  </>;
}
