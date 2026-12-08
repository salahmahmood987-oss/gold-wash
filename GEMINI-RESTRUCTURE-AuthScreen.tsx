import React, { useState } from 'react';
import { ApiError, loginByPhone, registerUser } from '../api';
import type { User } from '../types';

export function AuthScreen({ onAuthed }:{ onAuthed:(u:User)=>void }){
const [phone,setPhone]=useState('');
const [name,setName]=useState('');
const [code,setCode]=useState(['','','','','','']);
const [step,setStep]=useState<1|2>(1);
const [loading,setLoading]=useState(false);
const [err,setErr]=useState('');
const [msg,setMsg]=useState('');

function setDigit(i:number,v:string){
if(!/^[0-9]?$/.test(v)) return;
const n=[...code]; n[i]=v; setCode(n);
if(v && i<5){ const el=document.getElementById('otp-'+(i+1)); el?.focus(); }
}
async function sendCode(e:React.FormEvent){
e.preventDefault(); setErr(''); setMsg(''); setLoading(true);
try{
const p=phone.trim();
if(!/^01[0-9]{9}$/.test(p)) throw new Error('أدخل رقم موبايل مصري صحيح يبدأ بـ 01 ويتكوّن من 11 رقماً');
try{ await loginByPhone(p); }catch(err){ if(err instanceof ApiError && err.status===404){ await registerUser({ name:name.trim()||'عميل Gold Wash', phone:p }); await loginByPhone(p); } else throw err; }
setMsg(`أرسلنا كوداً إلى الرقم ${p}`);
setStep(2);
}catch(err:any){ setErr(err?.message||'تعذّر إرسال الكود'); }
finally{ setLoading(false); }
}
async function verify(e:React.FormEvent){
e.preventDefault(); setErr(''); setLoading(true);
try{
const c=code.join('');
if(c.length!==6) throw new Error('أدخل كود التحقق المكوّن من 6 أرقام');
// ملاحظة تنفيذية: ربط التحقق يتم هنا عبر loginByPhone بعد اعتماد الباك-إند للكود.
const u=await loginByPhone(phone.trim());
onAuthed(u);
}catch(err:any){ setErr(err?.message||'الكود غير صحيح'); }
finally{ setLoading(false); }
}

return (
<div className="gw-app">
<main className="gw-main">
<div className="gw-card" style={{maxWidth:520,margin:'40px auto'}}>
<h1 style={{margin:'0 0 6px'}}>أهلاً بك في Gold Wash</h1>
<p className="gw-note" style={{marginTop:0}}>سجّل دخولك برقم موبايلك لمتابعة غسيل عربيتك.</p>
{err && <div className="gw-alert red">{err}</div>}
{msg && <div className="gw-alert green">{msg}</div>}
{step===1 ? (
<form onSubmit={sendCode} className="gw-stack">
<label className="gw-label" htmlFor="auth-name">الاسم (للتسجيل لأول مرة)</label>
<input id="auth-name" value={name} onChange={e=>setName(e.target.value)} placeholder="مثال: أحمد محمد" />
<label className="gw-label" htmlFor="auth-phone">رقم الموبايل</label>
<input id="auth-phone" dir="ltr" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value.replace(/[^0-9]/g,''))} placeholder="01xxxxxxxxx" />
<button className="gw-btn gw-btn-gold gw-btn-block" disabled={loading}>{loading?'جارٍ الإرسال…':'إرسال كود التأكيد'}</button>
</form>
) : (
<form onSubmit={verify} className="gw-stack">
<p style={{margin:0}}>أدخل كود التحقق المكوّن من 6 أرقام</p>
<div className="gw-otp">
{code.map((d,i)=>(
<input key={i} id={'otp-'+i} value={d} inputMode="numeric" maxLength={1} onChange={e=>setDigit(i,e.target.value)} />
))}
</div>
<button className="gw-btn gw-btn-gold gw-btn-block" disabled={loading}>{loading?'جارٍ التحقق…':'تأكيد الدخول'}</button>
<button type="button" className="gw-btn gw-btn-outline gw-btn-block" onClick={()=>{ setStep(1); setMsg(''); setErr(''); }}>تغيير رقم الموبايل</button>
</form>
)}
</div>
</main>
</div>
);
}
