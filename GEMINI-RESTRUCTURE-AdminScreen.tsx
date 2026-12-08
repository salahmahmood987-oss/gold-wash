import React, { useCallback, useEffect, useState } from 'react';
import {
getAdminComplaints,
getAdminTasks,
getAdminUsers,
registerWorker,
updateComplaint,
} from '../api';
import type { AdminComplaint, AdminTask, AdminUser } from '../types';

export function AdminScreen({ user }:{ user:{ id:number } }){
const [tab,setTab]=useState<'tasks'|'complaints'|'users'>('tasks');
const [tasks,setTasks]=useState<AdminTask[]>([]);
const [complaints,setComplaints]=useState<AdminComplaint[]>([]);
const [users,setUsers]=useState<AdminUser[]>([]);
const [loading,setLoading]=useState(true);
const [err,setErr]=useState('');
const [msg,setMsg]=useState('');
const [wName,setWName]=useState('');
const [wPhone,setWPhone]=useState('');
const [saving,setSaving]=useState(false);
const [replies,setReplies]=useState<Record<number,string>>({});

const load=useCallback(async()=>{
setLoading(true); setErr('');
try{
const [t,c,u]=await Promise.all([getAdminTasks(),getAdminComplaints(),getAdminUsers()]);
setTasks(t); setComplaints(c); setUsers(u);
}catch{ setErr('تعذّر تحميل بيانات لوحة المشرف'); }
finally{ setLoading(false); }
},[]);
useEffect(()=>{ load(); },[load]);

async function addWorker(e:React.FormEvent){
e.preventDefault(); setErr(''); setMsg('');
if(!wName.trim() || !/^01[0-9]{9}$/.test(wPhone.trim())){ setErr('أدخل اسم العامل ورقم موبايل مصري صحيح'); return; }
setSaving(true);
try{
await registerWorker({ name:wName.trim(), phone:wPhone.trim() });
setMsg('تم تسجيل العامل بنجاح'); setWName(''); setWPhone('');
await load();
}catch(err:any){ setErr(err?.message||'تعذّر تسجيل العامل'); }
finally{ setSaving(false); }
}
async function changeComplaint(id:number,status:'open'|'in_progress'|'resolved'){
setErr(''); setMsg('');
try{
await updateComplaint(id,{ status, admin_reply: replies[id]||undefined });
setMsg('تم تحديث الشكوى بنجاح'); await load();
}catch{ setErr('تعذّر تحديث الشكوى'); }
}

const cBadge=(s:string)=> s==='resolved'
? <span className="gw-badge green">تمت المعالجة</span>
: s==='in_progress'
? <span className="gw-badge">قيد المعالجة</span>
: <span className="gw-badge red">مفتوحة</span>;

return (
<div className="gw-stack">
{err && <div className="gw-alert red">{err}</div>}
{msg && <div className="gw-alert green">{msg}</div>}

<section className="gw-card">
<h2 style={{marginTop:0}}>تسجيل عامل غسيل جديد</h2>
<form onSubmit={addWorker} className="gw-grid cols-2">
<input value={wName} onChange={e=>setWName(e.target.value)} placeholder="اسم العامل" />
<input dir="ltr" inputMode="tel" value={wPhone} onChange={e=>setWPhone(e.target.value.replace(/[^0-9]/g,''))} placeholder="01xxxxxxxxx" />
<button className="gw-btn gw-btn-gold" disabled={saving}>{saving?'جارٍ الحفظ…':'تسجيل العامل'}</button>
</form>
</section>

<section className="gw-card">
<div className="gw-tabs">
<button className={tab==='tasks'?'active':''} onClick={()=>setTab('tasks')}>المهام</button>
<button className={tab==='complaints'?'active':''} onClick={()=>setTab('complaints')}>الشكاوى ({complaints.filter(c=>c.status!=='resolved').length})</button>
<button className={tab==='users'?'active':''} onClick={()=>setTab('users')}>المستخدمون</button>
</div>

{loading ? <p className="gw-note">جارٍ تحميل البيانات…</p> : tab==='tasks' ? (
tasks.length===0 ? <div className="gw-empty">لا توجد مهام بعد.</div> : tasks.map(t=>(
<article key={t.id} className="gw-subcard" style={{marginBottom:10}}>
<div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
<strong>مهمة #{t.id}</strong>
<span className="gw-badge">{t.status}</span>
{t.has_complaint && <span className="gw-badge red">يوجد شكوى</span>}
</div>
<div className="gw-note" style={{marginTop:6}}>
السيارة: {t.vehicle?.make_model} • التاريخ: {t.date} • النطاق: {t.area||'—'} • العميل: {t.customer_name}
</div>
</article>
))
) : tab==='complaints' ? (
complaints.length===0 ? <div className="gw-empty">لا توجد شكاوى حالياً.</div> : complaints.map(c=>(
<article key={c.id} className="gw-subcard" style={{marginBottom:10}}>
<div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
<strong>شكوى #{c.id}</strong>
{cBadge(c.status)}
<span className="gw-note">{c.vehicle?.make_model} — {c.customer_name}</span>
</div>
<p style={{margin:'8px 0'}}>{c.details}</p>
<textarea rows={2} value={replies[c.id]||c.admin_reply||''} onChange={e=>setReplies({...replies,[c.id]:e.target.value})} placeholder="اكتب رد الإدارة…" />
<div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:8}}>
<button className="gw-btn gw-btn-outline" onClick={()=>changeComplaint(c.id,'in_progress')}>قيد المعالجة</button>
<button className="gw-btn gw-btn-gold" onClick={()=>changeComplaint(c.id,'resolved')}>حلّ الشكوى</button>
</div>
</article>
))
) : (
users.length===0 ? <div className="gw-empty">لا يوجد مستخدمون بعد.</div> : users.map(u=>(
<article key={u.id} className="gw-subcard" style={{marginBottom:10}}>
<strong>{u.name}</strong> <span className="gw-badge">{u.role}</span>
<div className="gw-note">الموبايل: {u.phone}</div>
<div className="gw-note">السيارات: {u.vehicles?.map(v=>`${v.make_model} (${v.license_plate})`).join('، ')||'لا توجد سيارات'}</div>
</article>
))
)}
</section>
</div>
);
}
