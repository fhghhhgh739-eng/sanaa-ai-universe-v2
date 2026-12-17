"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
type Health = {status:string; service:string; mode:string; scheduled_learning:boolean};
type Memory = {id:number; title:string; content:string; source_url?:string; category:string; verification_status:string; created_at:string};
type Proposal = {id:number; title:string; rationale:string; test_plan:string; status:string; approved_by_owner:boolean};
type Tab = "overview"|"assistant"|"editor"|"academy"|"memory"|"learning"|"evolution"|"security"|"settings";

const nav: {id:Tab; label:string; icon:string}[] = [
  {id:"overview",label:"الرئيسية",icon:"◫"},{id:"assistant",label:"المساعد",icon:"✧"},
  {id:"editor",label:"استوديو المونتاج",icon:"▶"},{id:"academy",label:"الأكاديمية",icon:"▤"},{id:"memory",label:"الذاكرة",icon:"◉"},
  {id:"learning",label:"التعلّم",icon:"↗"},{id:"evolution",label:"التطور",icon:"⟳"},
  {id:"security",label:"الأمان",icon:"⬡"},{id:"settings",label:"الإعدادات",icon:"⚙"}
];
const courses = [
  ["البرمجة وعلوم الحاسوب","من أساسيات Python إلى هندسة البرمجيات","CODE"],
  ["الذكاء الاصطناعي","تعلم الآلة، الشبكات العصبية، وتقييم النماذج","AI"],
  ["الأمن السيبراني الدفاعي","الشبكات، التحليل، وتقوية الأنظمة المصرح بها","SEC"],
  ["الرياضيات والعلوم","الجبر، التفاضل، الفيزياء، والإحصاء","SCI"],
  ["الهندسة والإلكترونيات","الأنظمة المضمنة، الدوائر، والمحاكاة","ENG"],
  ["التصميم وصناعة الألعاب","واجهات المستخدم، الرسوم، ومنطق الألعاب","GAME"]
];

export default function Home(){
 const [tab,setTab]=useState<Tab>("overview");
 const [health,setHealth]=useState<Health|null>(null);
 const [memory,setMemory]=useState<Memory[]>([]);
 const [proposals,setProposals]=useState<Proposal[]>([]);
 const [message,setMessage]=useState("");
 const [reply,setReply]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [memTitle,setMemTitle]=useState(""); const [memContent,setMemContent]=useState(""); const [memUrl,setMemUrl]=useState(""); const [memCategory,setMemCategory]=useState("general");
 const [renderFile,setRenderFile]=useState<File|null>(null); const [renderAspect,setRenderAspect]=useState("9:16"); const [renderBusy,setRenderBusy]=useState(false); const [renderStatus,setRenderStatus]=useState("");
 const [editName,setEditName]=useState("SANAA Gaming Edit"); const [editSeconds,setEditSeconds]=useState("90"); const [editPlatform,setEditPlatform]=useState("shorts"); const [editStyle,setEditStyle]=useState("gaming"); const [editBpm,setEditBpm]=useState("120"); const [editNotes,setEditNotes]=useState(""); const [editPlan,setEditPlan]=useState<any>(null); const [editFeedback,setEditFeedback]=useState("");
 const [propTitle,setPropTitle]=useState(""); const [propWhy,setPropWhy]=useState(""); const [propTest,setPropTest]=useState("");

 async function request(path:string, init?:RequestInit){
   const r=await fetch(`${API}${path}`,{...init,headers:{"Content-Type":"application/json",...(init?.headers||{})}});
   const data=await r.json().catch(()=>({}));
   if(!r.ok) throw new Error(data.detail||`HTTP ${r.status}`);
   return data;
 }
 async function refresh(){
   try{
     const [h,m,p]=await Promise.all([request("/health"),request("/api/memory"),request("/api/improvements")]);
     setHealth(h);setMemory(m);setProposals(p);setError("");
   }catch(e){setError(e instanceof Error?e.message:"تعذر الاتصال بالخادم.")}
 }
 useEffect(()=>{refresh()},[]);
 async function ask(){
   if(!message.trim())return;setBusy(true);setReply("");setNotice("");
   try{const d=await request("/api/chat",{method:"POST",body:JSON.stringify({message})});setReply(d.answer||"لم يصل رد.");}
   catch(e){setReply(e instanceof Error?e.message:"فشل الطلب.");}finally{setBusy(false);}
 }
 async function learn(){
   setBusy(true);setNotice("");
   try{const d=await request("/api/learning/run",{method:"POST"});setNotice(`انتهت الدورة: ${d.status}. الموضوعات: ${d.topics_count}، العناصر المحفوظة: ${d.saved_count}. ${d.notes||""}`);await refresh();}
   catch(e){setNotice(e instanceof Error?e.message:"تعذر تشغيل التعلم.");}finally{setBusy(false);}
 }
 async function saveMemory(){
   if(!memTitle.trim()||!memContent.trim())return;setBusy(true);
   try{await request("/api/memory",{method:"POST",body:JSON.stringify({title:memTitle,content:memContent,source_url:memUrl||null,category:memCategory})});setMemTitle("");setMemContent("");setMemUrl("");setNotice("تم حفظ العنصر في الذاكرة بحالة: يحتاج إلى مراجعة.");await refresh();}
   catch(e){setNotice(e instanceof Error?e.message:"تعذر الحفظ.");}finally{setBusy(false);}
 }
 async function createEditPlan(){
   setBusy(true);setNotice("");setEditPlan(null);
   try{const d=await request("/api/editor/plan",{method:"POST",body:JSON.stringify({project_name:editName,footage_seconds:Number(editSeconds),platform:editPlatform,style:editStyle,music_bpm:Number(editBpm),notes:editNotes})});setEditPlan(d);setNotice("تم إنشاء خطة المونتاج الأولية.");}
   catch(e){setNotice(e instanceof Error?e.message:"تعذر إنشاء الخطة.");}finally{setBusy(false);}
 }
 async function renderUploadedVideo(){
   if(!renderFile)return;setRenderBusy(true);setRenderStatus("جارٍ رفع الفيديو ومعالجته...");
   try{const form=new FormData();form.append("file",renderFile);form.append("aspect_ratio",renderAspect);
     const response=await fetch(`${API}/api/editor/render`,{method:"POST",body:form});
     if(!response.ok){const d=await response.json().catch(()=>({}));throw new Error(d.detail||`HTTP ${response.status}`)}
     const blob=await response.blob();const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="sanaa-ai-export.mp4";a.click();URL.revokeObjectURL(url);setRenderStatus("اكتمل تصدير MP4 بنجاح.");
   }catch(e){setRenderStatus(e instanceof Error?e.message:"فشل التصدير.");}finally{setRenderBusy(false);}
 }
 async function saveEditFeedback(){
   if(!editFeedback.trim())return;setBusy(true);
   try{await request("/api/editor/feedback",{method:"POST",body:JSON.stringify({project_name:editName,feedback:editFeedback,preferred_style:editStyle})});setEditFeedback("");setNotice("تم حفظ ملاحظات المونتاج في الذاكرة للرجوع إليها في التطوير اللاحق.");}
   catch(e){setNotice(e instanceof Error?e.message:"تعذر حفظ الملاحظات.");}finally{setBusy(false);}
 }
 async function propose(){
   if(!propTitle.trim()||!propWhy.trim()||!propTest.trim())return;setBusy(true);
   try{await request("/api/improvements/propose",{method:"POST",body:JSON.stringify({title:propTitle,rationale:propWhy,test_plan:propTest})});setPropTitle("");setPropWhy("");setPropTest("");setNotice("تم تسجيل مقترح التطوير. لم يتم تعديل الكود أو نشره تلقائياً.");await refresh();}
   catch(e){setNotice(e instanceof Error?e.message:"تعذر تسجيل المقترح.");}finally{setBusy(false);}
 }
 const live = health?.mode==="live";
 const title = nav.find(n=>n.id===tab)?.label;
 const reviewed = useMemo(()=>memory.filter(x=>x.verification_status==="verified").length,[memory]);
 return <main className="shell" dir="rtl">
  <aside className="sidebar">
   <div className="brand"><div className="brandmark">S</div><div><b>SANAA AI</b><small>ULTIMATE WORKSPACE</small></div></div>
   <div className="navlabel">مساحة العمل</div>
   {nav.map(n=><button key={n.id} className={`navitem ${tab===n.id?"active":""}`} onClick={()=>{setTab(n.id);setNotice("");}}><span>{n.icon}</span>{n.label}</button>)}
   <div className="sidebottom"><span className={`dot ${health?.status==="ok"?"online":""}`}></span>{health?.status==="ok"?"الخادم متصل":"الخادم غير متصل"}<small>نسخة تأسيسية قابلة للتوسعة</small></div>
  </aside>
  <section className="main">
   <header className="topbar"><div><div className="eyebrow">PRIVATE INTELLIGENCE PLATFORM</div><h1>{title}</h1></div><button className="outline" onClick={refresh}>↻ تحديث الحالة</button></header>
   {error&&<div className="alert danger">{error} — تأكد من تشغيل الخادم.</div>}
   {notice&&<div className="alert">{notice}</div>}
   {tab==="overview"&&<><section className="hero"><div><div className="pill">● نظام موحد متعدد الوحدات</div><h2>مركز قيادة <span>SANAA</span></h2><p>مساحة واحدة للمحادثة والمعرفة والتعلّم والأكاديمية وتحسين النظام.</p><button onClick={()=>setTab("assistant")}>ابدأ محادثة <b>←</b></button></div><div className="orb"><div className="orbcore">S</div></div></section>
    <div className="stats"><Stat label="حالة الخادم" value={health?.status==="ok"?"متصل":"غير متصل"} sub="Backend API"/><Stat label="اتصال النموذج" value={live?"فعلي":"تجريبي"} sub={live?"مزود API متصل":"يلزم مفتاح API"}/><Stat label="عناصر الذاكرة" value={String(memory.length)} sub={`${reviewed} موثّق`}/><Stat label="مقترحات التطوير" value={String(proposals.length)} sub="لا تُنشر تلقائياً"/></div>
    <div className="grid2"><Panel title="الوحدات الرئيسية" desc="انتقل إلى أي وحدة من القائمة الجانبية."><div className="quickgrid">{nav.slice(1).map(n=><button className="quick" key={n.id} onClick={()=>setTab(n.id)}><b>{n.icon}　{n.label}</b><small>فتح الوحدة ←</small></button>)}</div></Panel><Panel title="حالة التشغيل" desc="الحالة الفعلية التي أبلغ عنها الخادم."><div className="statusrow"><span>الخادم</span><b>{health?.status||"غير معروف"}</b></div><div className="statusrow"><span>وضع النموذج</span><b>{health?.mode||"غير معروف"}</b></div><div className="statusrow"><span>التعلم المجدول</span><b>{health?.scheduled_learning?"مفعّل":"متوقف"}</b></div></Panel></div>
   </>}
   {tab==="assistant"&&<Panel title="المساعد الذكي" desc="أرسل سؤالك إلى النموذج المتصل بالخادم."><textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="اكتب سؤالك أو المهمة التي تريد تنفيذها..."/><button disabled={busy||!message.trim()} onClick={ask}>{busy?"جارٍ التنفيذ...":"إرسال إلى SANAA"}</button>{reply&&<div className="reply">{reply}</div>}<p className="hint">يظهر وضع الاتصال في الصفحة الرئيسية. في وضع Demo لا يتم استدعاء نموذج خارجي.</p></Panel>}
   {tab==="editor"&&<><Panel title="SANAA AI EDITOR BRAIN" desc="مساعد مونتاج ذكي ينشئ خطة قصّات قابلة للتعديل وفق نوع الفيديو والإيقاع. هذه النسخة لا تدّعي مشاهدة الفيديو أو تصديره بعد."><input value={editName} onChange={e=>setEditName(e.target.value)} placeholder="اسم المشروع"/><label>مدة المادة الخام بالثواني</label><input type="number" min="5" max="3600" value={editSeconds} onChange={e=>setEditSeconds(e.target.value)}/><label>منصة النشر</label><select value={editPlatform} onChange={e=>setEditPlatform(e.target.value)}><option value="shorts">Shorts / Reels / TikTok — عمودي 9:16</option><option value="youtube">YouTube — 16:9</option><option value="landscape">فيديو أفقي قصير — 16:9</option></select><label>أسلوب المونتاج</label><select value={editStyle} onChange={e=>setEditStyle(e.target.value)}><option value="gaming">ألعاب سريع</option><option value="cinematic">سينمائي</option><option value="vlog">فلوق</option><option value="educational">تعليمي</option></select><label>سرعة الموسيقى BPM</label><input type="number" min="40" max="240" value={editBpm} onChange={e=>setEditBpm(e.target.value)}/><textarea value={editNotes} onChange={e=>setEditNotes(e.target.value)} placeholder="ملاحظاتك: لحظات مهمة، تعليق صوتي، مؤثرات مطلوبة..."/><button disabled={busy||!editName.trim()||Number(editSeconds)<5||Number(editSeconds)>3600} onClick={createEditPlan}>{busy?"جارٍ التحليل...":"إنشاء خطة المونتاج"}</button><div className="hint">ارفع مقطعاً واحداً لتحويله فعلياً إلى MP4 مع ضبط المقاس. هذه أداة تحويل/تهيئة فيديو وليست بعدُ مونتاجاً تلقائياً متعدد اللقطات أو تحليلاً دلالياً للمشاهد.</div>
   <h3>تصدير فيديو فعلي عبر FFmpeg</h3><input type="file" accept="video/mp4,video/quicktime,video/webm,video/x-matroska" onChange={e=>setRenderFile(e.target.files?.[0]||null)}/>
   <label>مقاس التصدير</label><select value={renderAspect} onChange={e=>setRenderAspect(e.target.value)}><option value="9:16">عمودي 9:16 — 1080×1920</option><option value="16:9">أفقي 16:9 — 1920×1080</option></select>
   <button disabled={renderBusy||!renderFile} onClick={renderUploadedVideo}>{renderBusy?"جارٍ التصدير...":"رفع وتصدير MP4"}</button>{renderStatus&&<div className="callout">{renderStatus}</div>}</Panel>{editPlan&&<Panel title="خطة المونتاج" desc={`${editPlan.style} · ${editPlan.aspect_ratio} · ${editPlan.segments.length} مقطع مقترح`}><div className="callout">{editPlan.disclaimer}</div>{editPlan.tips.map((t:string,i:number)=><div className="statusrow" key={i}><span>{i+1}. {t}</span></div>)}<h3>جدول القصّات الأولي</h3><div className="list">{editPlan.segments.slice(0,30).map((x:any)=><div className="listitem" key={x.index}><b>مقطع {x.index} — {x.duration} ثانية</b><span>{x.source_in}s ← {x.source_out}s</span><small>{x.note}</small></div>)}</div><textarea value={editFeedback} onChange={e=>setEditFeedback(e.target.value)} placeholder="اكتب ما الذي أعجبك أو ما الذي تريد تغييره في هذه الخطة..."/><button disabled={busy||!editFeedback.trim()} onClick={saveEditFeedback}>حفظ تفضيلاتي وتعليقاتي</button><button onClick={()=>{const blob=new Blob([JSON.stringify(editPlan,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="sanaa-edit-plan.json";a.click();URL.revokeObjectURL(url);}}>تصدير خطة المشروع JSON</button></Panel>}</>}
   {tab==="academy"&&<><div className="intro">مسارات تعليمية منظمة. هذه كتالوجات أولية؛ ربط الدروس والاختبارات وتتبع التقدم يأتي ضمن مراحل التطوير التالية.</div><div className="coursegrid">{courses.map(c=><article className="course" key={c[2]}><div className="courseicon">{c[2]}</div><h3>{c[0]}</h3><p>{c[1]}</p><span>مسار قيد الإعداد</span></article>)}</div></>}
   {tab==="memory"&&<><Panel title="إضافة معرفة" desc="احفظ ملاحظة أو معلومة مع مصدرها. كل إدخال جديد يبدأ بحالة يحتاج إلى مراجعة."><input value={memTitle} onChange={e=>setMemTitle(e.target.value)} placeholder="عنوان المعرفة"/><textarea value={memContent} onChange={e=>setMemContent(e.target.value)} placeholder="المحتوى أو الملخص..."/><input value={memUrl} onChange={e=>setMemUrl(e.target.value)} placeholder="رابط المصدر (اختياري)"/><select value={memCategory} onChange={e=>setMemCategory(e.target.value)}><option value="general">عام</option><option value="programming">برمجة</option><option value="science">علوم</option><option value="ai">ذكاء اصطناعي</option><option value="security">أمن دفاعي</option></select><button disabled={busy||!memTitle.trim()||!memContent.trim()} onClick={saveMemory}>حفظ في الذاكرة</button></Panel><Panel title="قاعدة المعرفة" desc={`${memory.length} عنصر محفوظ`}><MemoryList items={memory}/></Panel></>}
   {tab==="learning"&&<Panel title="محرك التعلم" desc="يجمع ملخصات بحثية عبر إعدادات الخادم، عند توفير مفتاح ومصادر البحث."><div className="callout">لا تُعتبر المعلومات موثوقة تلقائياً. العناصر الناتجة تحفظ بحالة «يحتاج إلى مراجعة» حتى يتم التحقق منها.</div><button disabled={busy} onClick={learn}>{busy?"جارٍ تشغيل الدورة...":"تشغيل دورة تعلم الآن"}</button><div className="statusrow"><span>التعلم المجدول</span><b>{health?.scheduled_learning?"مفعّل":"متوقف"}</b></div><p className="hint">التشغيل التلقائي يحتاج إعداد LEARNING_ENABLED وجدولة الخادم وسياسة مصادر وحدود إنفاق.</p></Panel>}
   {tab==="evolution"&&<><Panel title="محرك التطور" desc="سجل مقترحات التحسين وخطط اختبارها. لا يوجد نشر ذاتي في هذه النسخة."><input value={propTitle} onChange={e=>setPropTitle(e.target.value)} placeholder="عنوان التحسين المقترح"/><textarea value={propWhy} onChange={e=>setPropWhy(e.target.value)} placeholder="لماذا نحتاج هذا التحسين؟"/><textarea value={propTest} onChange={e=>setPropTest(e.target.value)} placeholder="كيف سنختبر نجاحه؟"/><button disabled={busy||!propTitle.trim()||!propWhy.trim()||!propTest.trim()} onClick={propose}>تسجيل المقترح</button></Panel><Panel title="سجل التحسينات"><div className="list">{proposals.length===0?<p className="muted">لا توجد مقترحات بعد.</p>:proposals.map(p=><div className="listitem" key={p.id}><b>{p.title}</b><span>{p.status} · {p.approved_by_owner?"موافق عليه":"بانتظار المراجعة"}</span><p>{p.rationale}</p><small>خطة الاختبار: {p.test_plan}</small></div>)}</div></Panel></>}
   {tab==="security"&&<Panel title="الأمان والحوكمة" desc="ضوابط تشغيل يجب استكمالها قبل النشر العام."><div className="securitylist">{["لا تضع مفاتيح API في الواجهة أو مستودع عام.","فعّل المصادقة وتحديد الصلاحيات قبل نشر الخادم.","اعزل تنفيذ الأكواد في حاويات مؤقتة بلا أسرار أو وصول غير ضروري للشبكة.","استخدم حدود إنفاق ومعدلات طلبات وسجلات تدقيق.","احتفظ بنسخ احتياطية واختبر الاستعادة.","اطلب موافقة المالك على نشر التغييرات الحساسة."] .map(x=><div key={x}>✓　{x}</div>)}</div><div className="callout warning">لا تنشر هذه النسخة على الإنترنت قبل إضافة المصادقة وTLS وإدارة الأسرار وتقييد CORS.</div></Panel>}
   {tab==="settings"&&<Panel title="إعدادات الاتصال" desc="تدار الأسرار من بيئة الخادم فقط. لا تدخل مفتاح API في هذه الصفحة."><div className="statusrow"><span>عنوان API الحالي</span><b className="ltr">{API}</b></div><div className="statusrow"><span>النموذج</span><b>{live?"متصل عبر الخادم":"غير مضبوط أو Demo"}</b></div><p className="hint">لتغيير المزود أو النموذج، عدّل متغيرات البيئة في الخادم ثم أعد تشغيله. ستضاف إدارة مزودين متعددة ومقارنة النماذج في مرحلة لاحقة.</p><button className="outline" onClick={refresh}>اختبار الاتصال</button></Panel>}
   <footer>SANAA AI ULTIMATE · Single Workspace Foundation · لا تعني الواجهة أن كل التكاملات الخارجية قد فُعّلت.</footer>
  </section>
 </main>
}
function Stat({label,value,sub}:{label:string;value:string;sub:string}){return <article className="stat"><small>{label}</small><b>{value}</b><span>{sub}</span></article>}
function Panel({title,desc,children}:{title:string;desc?:string;children:ReactNode}){return <section className="panel"><div className="panelhead"><h2>{title}</h2>{desc&&<p>{desc}</p>}</div>{children}</section>}
function MemoryList({items}:{items:Memory[]}){return <div className="list">{items.length===0?<p className="muted">لا توجد معلومات محفوظة بعد.</p>:items.map(x=><article className="listitem" key={x.id}><b>{x.title}</b><span>{x.category} · {x.verification_status}</span><p>{x.content.slice(0,320)}</p>{x.source_url&&<a href={x.source_url} target="_blank" rel="noreferrer">فتح المصدر ↗</a>}</article>)}</div>}
