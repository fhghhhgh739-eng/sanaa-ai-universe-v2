const $=id=>document.getElementById(id);
let stream=null, timer=null, previous=null, latest=null, events=JSON.parse(localStorage.getItem("sanaaEvents")||"[]");
const canvas=$("overlay"),ctx=canvas.getContext("2d",{willReadFrequently:true}),video=$("video");
function stamp(){return new Date().toLocaleString()}
function addEvent(type,detail){const e={id:crypto.randomUUID(),time:new Date().toISOString(),type,detail,label:null};events.unshift(e);events=events.slice(0,200);latest=e;save();render();return e}
function save(){localStorage.setItem("sanaaEvents",JSON.stringify(events))}
function render(){$("eventCount").textContent=events.length;$("log").innerHTML=events.length?events.map(e=>`<div class="logitem">${escapeHtml(e.detail)}${e.label?` — التصنيف: ${escapeHtml(e.label)}`:""}<small>${new Date(e.time).toLocaleString()}</small></div>`).join(""):'<div class="empty">لا توجد أحداث بعد.</div>'}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function start(){try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});video.srcObject=stream;$("placeholder").hidden=true;$("startCamera").disabled=true;$("stopCamera").disabled=false;$("snapshot").disabled=false;addEvent("camera","تم تشغيل الكاميرا بإذن المستخدم");timer=setInterval(analyze,800)}catch(e){addEvent("camera","تعذر تشغيل الكاميرا: "+e.message)}}
function stop(){if(timer)clearInterval(timer);timer=null;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;$("placeholder").hidden=false;$("startCamera").disabled=false;$("stopCamera").disabled=true;$("snapshot").disabled=true;ctx.clearRect(0,0,canvas.width,canvas.height);previous=null}
function analyze(){if(!video.videoWidth)return;const w=160,h=Math.round(160*video.videoHeight/video.videoWidth);canvas.width=w;canvas.height=h;ctx.drawImage(video,0,0,w,h);const cur=ctx.getImageData(0,0,w,h),d=cur.data;let diff=0,n=0;if(previous){for(let i=0;i<d.length;i+=16){diff+=Math.abs(d[i]-previous[i])+Math.abs(d[i+1]-previous[i+1])+Math.abs(d[i+2]-previous[i+2]);n+=3}}previous=new Uint8ClampedArray(d);const score=n?Math.min(100,Math.round(diff/(n*255)*100*4)):0;$("motionScore").textContent=score+"%";$("meterFill").style.width=score+"%";if(score>17&&Math.random()>.7)addEvent("motion","تم رصد تغيّر بصري؛ يحتاج إلى مراجعة بشرية");}
$("startCamera").onclick=start;$("stopCamera").onclick=stop;
$("snapshot").onclick=()=>addEvent("review","ملاحظة يدوية من المشهد الحالي");
$("labelLatest").onclick=()=>{if(!latest){alert("لا توجد ملاحظة لتصنيفها");return}latest.label=$("labelSelect").value;save();render();addEvent("learning","تم حفظ تصنيف مراجعة: "+latest.label)};
$("exportData").onclick=()=>{const blob=new Blob([JSON.stringify({schema:"sanaa-review-v1",exportedAt:new Date().toISOString(),events},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="sanaa-learning-review.json";a.click();URL.revokeObjectURL(a.href)};
$("clearLog").onclick=()=>{if(confirm("مسح سجل الأحداث المحلي؟")){events=[];latest=null;save();render()}};
$("langBtn").onclick=()=>alert("واجهة الإنجليزية الكاملة ستضاف في إصدار لاحق. The current prototype interface is Arabic.");
setInterval(()=>$("clock").textContent=stamp(),1000);render();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));