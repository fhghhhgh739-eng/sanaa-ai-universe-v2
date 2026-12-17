'use client';
import { useEffect, useState } from 'react';
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
type Health = {status:string; mode:string; scheduled_learning:boolean};
export default function Home(){
 const [health,setHealth]=useState<Health|null>(null); const [message,setMessage]=useState(''); const [reply,setReply]=useState(''); const [busy,setBusy]=useState(false); const [memory,setMemory]=useState<any[]>([]); const [error,setError]=useState('');
 async function refresh(){try{const h=await fetch(`${API}/health`);setHealth(await h.json());const m=await fetch(`${API}/api/memory`);setMemory(await m.json());setError('')}catch{setError('تعذر الاتصال بالخادم. شغّل Backend أولاً.')}}
 useEffect(()=>{refresh()},[]);
 async function ask(){if(!message.trim())return;setBusy(true);setReply('');try{const r=await fetch(`${API}/api/chat`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message})});const d=await r.json();setReply(d.answer||d.detail||'حدث خطأ')}catch{setReply('تعذر الاتصال بالخادم')}finally{setBusy(false)}}
 async function learn(){setBusy(true);try{const r=await fetch(`${API}/api/learning/run`,{method:'POST'});const d=await r.json();setReply(`نتيجة دورة التعلم: ${d.status} — موضوعات: ${d.topics_count} — محفوظ: ${d.saved_count}. ${d.notes}`);await refresh()}catch{setReply('فشل تشغيل التعلم. تحقق من الخادم والإعدادات.')}finally{setBusy(false)}}
 return <main className="wrap"><header><div><p className="eyebrow">PRIVATE INTELLIGENCE WORKSPACE</p><h1>SANAA <span>AI</span></h1><p className="muted">مركز الذكاء والذاكرة والتعلم والتطوير</p></div><button className="ghost" onClick={refresh}>تحديث الحالة</button></header>
 {error&&<p className="error">{error}</p>}<section className="stats"><article><small>حالة الخادم</small><b>{health?.status==='ok'?'متصل':'غير متصل'}</b></article><article><small>وضع الذكاء</small><b>{health?.mode==='live'?'اتصال فعلي':'وضع تجريبي'}</b></article><article><small>عناصر الذاكرة</small><b>{memory.length}</b></article><article><small>التعلم المجدول</small><b>{health?.scheduled_learning?'مفعّل':'متوقف'}</b></article></section>
 <section className="panel"><h2>تحدث مع SANAA</h2><textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="اكتب سؤالك هنا..."/><button onClick={ask} disabled={busy}>{busy?'جارٍ التنفيذ...':'إرسال السؤال'}</button>{reply&&<div className="reply">{reply}</div>}</section>
 <section className="panel"><h2>محرك التعلم</h2><p className="muted">يجمع ملخصات بحثية مع روابط المصادر ويحفظها للمراجعة. لا يرقّي المعلومات تلقائياً إلى حقائق موثوقة.</p><button className="secondary" onClick={learn} disabled={busy}>تشغيل دورة تعلم الآن</button></section>
 <section className="panel"><h2>الذاكرة المعرفية</h2>{memory.length===0?<p className="muted">لا توجد عناصر محفوظة بعد.</p>:memory.slice(0,8).map(x=><div className="memory" key={x.id}><b>{x.title}</b><small>{x.category} · {x.verification_status}</small><p>{x.content?.slice(0,240)}</p>{x.source_url&&<a href={x.source_url} target="_blank" rel="noreferrer">فتح المصدر</a>}</div>)}</section>
 <footer>نسخة تأسيسية 0.1 · لم يتم نشرها على الإنترنت بعد</footer></main>
}
