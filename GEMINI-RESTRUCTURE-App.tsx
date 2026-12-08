import { useEffect, useRef, useState } from 'react';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { ApiError, getCurrentUser } from './api';
import { AuthScreen } from './screens/AuthScreen';
import { CustomerScreen } from './screens/CustomerScreen';
import { WorkerScreen } from './screens/WorkerScreen';
import { AdminScreen } from './screens/AdminScreen';
import type { User } from './types';
import './styles.css';

function GwLogo(){
return (
<svg viewBox="0 0 512 512" className="gw-logo" role="img" aria-label="Gold Wash">
<rect width="512" height="512" rx="96" fill="#0b0b0d"/>
<rect x="14" y="14" width="484" height="484" rx="82" fill="none" stroke="#d4af37" strokeWidth="10"/>
<g fill="none" stroke="#d4af37" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round">
<path d="M108 300 L150 230 Q168 200 205 195 L305 195 Q345 195 365 225 L395 270 Q408 285 408 300 L408 320 L104 320 Z"/>
<path d="M118 268 L395 268"/>
<circle cx="175" cy="330" r="34" fill="#0b0b0d"/>
<circle cx="340" cy="330" r="34" fill="#0b0b0d"/>
<path d="M118 378 Q260 405 395 378"/>
</g>
<g fill="#d4af37">
<path d="M422 92 L433 122 L464 134 L433 146 L422 176 L411 146 L380 134 L411 122 Z"/>
<path d="M84 120 L90 136 L106 142 L90 148 L84 164 L78 148 L62 142 L78 136 Z"/>
</g>
</svg>
);
}

export default function App(){
const [user,setUser]=useState<User|null>(null);
const [role,setRole]=useState<'customer'|'worker'|'admin'>('customer');
const [loading,setLoading]=useState(true);
const [err,setErr]=useState('');
const booted=useRef(false);

useEffect(()=>{ if(booted.current) return; booted.current=true;
(async()=>{
try{ const u=await getCurrentUser(); setUser(u); setRole(u.role as any); }
catch(e){ if(e instanceof ApiError && e.status===401){ setUser(null); } else setErr('تعذّر تحميل الجلسة'); }
finally{ setLoading(false); }
})();
},[]);

if(loading) return <div className="gw-app"><main className="gw-main"><div className="gw-card">جارٍ التحميل…</div></main></div>;
if(!user) return <AuthScreen onAuthed={(u)=>{ setUser(u); setRole(u.role as any); }} />;

const roleLabel = role === 'customer' ? 'عميل' : role === 'worker' ? 'عامل غسيل' : role === 'admin' ? 'مشرف' : role;

return (
<div className="gw-app">
<header className="gw-header">
<div className="gw-header-in">
<GwLogo />
<div>
<div className="gw-title">Gold Wash</div>
<div className="gw-sub">غسيل سيارات متنقل</div>
</div>
<div className="gw-head-right">
<span className="gw-role">{roleLabel}</span>
<span className="gw-user">{user.name || user.phone}</span>
<button className="gw-logout" onClick={async()=>{ try{ await Filesystem.deleteFile({ path:'gw_token.txt', directory:Directory.Data }); }catch{} setUser(null); }}>خروج</button>
</div>
</div>
</header>
<main className="gw-main">
{err && <div className="gw-alert red">{err}</div>}
{user.role==='admin' && (
<nav className="gw-nav">
<button className={role==='customer'?'active':''} onClick={()=>setRole('customer')}>واجهة عميل</button>
<button className={role==='worker'?'active':''} onClick={()=>setRole('worker')}>واجهة عامل</button>
<button className={role==='admin'?'active':''} onClick={()=>setRole('admin')}>لوحة المشرف</button>
</nav>
)}
{role==='customer' && <CustomerScreen user={user} />}
{role==='worker' && <WorkerScreen user={user} />}
{role==='admin' && <AdminScreen user={user} />}
</main>
</div>
);
}
