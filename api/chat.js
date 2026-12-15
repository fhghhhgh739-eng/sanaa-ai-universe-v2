export default async function handler(req,res){
 if(req.method!=='POST') return res.status(405).json({error:'method'});
 const key=process.env.AI_API_KEY;
 if(!key) return res.status(501).json({error:'AI_API_KEY not set in Vercel Environment Variables'});
 const {prompt,type}=req.body||{};
 if(!prompt) return res.status(400).json({error:'prompt required'});
 let base=(process.env.AI_BASE_URL||'https://api.openai.com/v1').trim(); const m=base.match(/\((https?:\/\/[^)]+)\)/); if(m)base=m[1]; base=base.replace(/[\[\]]/g,'').replace(/\/$/,'');
 let model=(process.env.AI_MODEL||'gemini-3.5-flash-lite').trim(); if(model==='gemini-2.5-flash')model='gemini-3.5-flash-lite';
 try{
  const r=await fetch(base+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model,messages:[{role:'system',content:'أنت مساعد صناعة محتوى عربي لقنوات يوتيوب وتيك توك. أجب بالعربية البسيطة.'},{role:'user',content:`النوع: ${type||'ideas'}\nالطلب: ${prompt}`}]})});
  const d=await r.json();
  if(!r.ok) return res.status(r.status).json({error:(d.error?.message||JSON.stringify(d).slice(0,300))+' model='+model});
  return res.status(200).json({text:d.choices?.[0]?.message?.content||''});
 }catch(e){return res.status(500).json({error:String(e)})}
}
