import React, { useCallback, useEffect, useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { ApiError, completeTask, getWorkerTasks } from '../api';
import type { Task } from '../types';

type Cluster = { area: string; tasks: Task[] };

export function WorkerScreen({ user }:{ user:{ id:number } }){
const [date,setDate]=useState(()=>new Date().toISOString().slice(0,10));
const [clusters,setClusters]=useState<Cluster[]>([]);
const [loading,setLoading]=useState(true);
const [err,setErr]=useState('');
const [msg,setMsg]=useState('');
const [selected,setSelected]=useState<Task|null>(null);
const [photo,setPhoto]=useState<string>('');
const [saving,setSaving]=useState(false);

const load=useCallback(async()=>{
setLoading(true); setErr('');
try{ const c=await getWorkerTasks(date); setClusters(c as unknown as Cluster[]); }
catch{ setErr('تعذّر تحميل مهام اليوم'); }
finally{ setLoading(false); }
},[date]);
useEffect(()=>{ load(); },[load]);

async function takePhoto(){
try{
const p=await Camera.getPhoto({ quality:85, allowEditing:false, resultType:CameraResultType.Uri, source:CameraSource.Camera });
if(!p.webPath) return;
const res=await fetch(p.webPath); const blob=await res.blob();
const b64=await new Promise<string>((resolve)=>{ const r=new FileReader(); r.onload=()=>resolve(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
const name=`task-${selected?.id}-${Date.now()}.jpg`;
await Filesystem.writeFile({ path:name, data:b64, directory:Directory.Data });
setPhoto(name);
}catch{ setErr('تعذّر التقاط الصورة'); }
}
async function finish(){
if(!selected) return;
if(!photo){ setErr('التقط صورة الإتمام أولاً'); return; }
setSaving(true); setErr(''); setMsg('');
try{
await completeTask(selected.id, { completion_photo_url: photo });
setMsg('تم إتمام المهمة بنجاح');
setSelected(null); setPhoto('');
await load();
}catch(err:any){ setErr(err?.message||'تعذّر إتمام المهمة'); }
finally{ setSaving(false); }
}

const badge=(s:string)=>{
if(s==='completed') return <span className="gw-badge green">مكتمل</span>;
if(s==='in_progress') return <span className="gw-badge">قيد التنفيذ</span>;
return <span className="gw-badge">قيد الانتظار</span>;
};

return (
<div className="gw-stack">
{err && <div className="gw-alert red">{err}</div>}
{msg && <div className="gw-alert green">{msg}</div>}
<section className="gw-card">
<div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap',alignItems:'center'}}>
<h2 style={{margin:0}}>مهام اليوم</h2>
<input className="gw-date-input" type="date" value={date} onChange={e=>setDate(e.target.value)} style={{maxWidth:200}} />
</div>
{loading ? <p className="gw-note">جارٍ تحميل المهام…</p> : clusters.length===0 ? (
<div className="gw-empty">لا توجد مهام مجدولة في هذا اليوم.</div>
) : clusters.map(c=>(
<div key={c.area} className="gw-cluster">
<h3 style={{margin:'0 0 10px'}}>📍 نطاق {c.area}</h3>
{c.tasks.map(t=>(
<article key={t.id} className={`gw-subcard gw-task ${selected?.id===t.id?'selected':''}`} style={{marginBottom:10}} onClick={()=>{ setSelected(t); setPhoto(''); }}>
<div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
<strong>{t.vehicle?.make_model}</strong>
<span className="gw-note">#{t.id}</span>
{badge(t.status)}
{t.has_complaint && <span className="gw-badge red">تنبيه: يوجد شكوى على هذه السيارة</span>}
</div>
<div className="gw-note" style={{marginTop:6}}>
اللوحة: {t.vehicle?.license_plate} • العميل: {t.customer_name} • الغسيل: {t.wash_type==='dry'?'جاف':'مياه'}
</div>
<div className="gw-note">الوقت: {t.scheduled_time||'—'} • العنوان: {t.location_notes||'—'}</div>
</article>
))}
</div>
))}
</section>

{selected && (
<section className="gw-card">
<h2 style={{marginTop:0}}>تفاصيل غسلة السيارة #{selected.id}</h2>
{selected.has_complaint && <div className="gw-alert red">تنبيه: توجد شكوى نشطة على هذه السيارة — راجع التفاصيل قبل بدء الغسيل.</div>}
<div className="gw-kv">
<b>العربية</b><span>{selected.vehicle?.make_model} — {selected.vehicle?.license_plate}</span>
<b>العميل</b><span>{selected.customer_name} ({selected.customer_phone})</span>
<b>العنوان</b><span>{selected.location_notes||'—'}</span>
<b>الغسيل</b><span>{selected.wash_type==='dry'?'جاف':'مياه'}</span>
<b>الحالة</b><span>{selected.status}</span>
</div>
{selected.vehicle?.google_maps_url && (
<a className="gw-btn gw-btn-outline" style={{display:'inline-block',marginTop:12,textDecoration:'none'}} href={selected.vehicle.google_maps_url} target="_blank" rel="noreferrer">فتح الموقع في خرائط جوجل</a>
)}
<div style={{marginTop:14}}>
<button className="gw-btn gw-btn-outline" onClick={takePhoto}>📷 التقاط صورة الإتمام</button>
{photo && <p className="gw-note">تم التقاط الصورة ✓ ({photo})</p>}
</div>
<button className="gw-btn gw-btn-gold gw-btn-block" style={{marginTop:12}} onClick={finish} disabled={saving||!photo}>{saving?'جارٍ الحفظ…':'إتمام المهمة'}</button>
</section>
)}
</div>
);
}
