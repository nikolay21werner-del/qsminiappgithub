"use strict";

const {verifyTelegramInitData}=require("../ai/nexus");
const {createHash}=require("node:crypto");
const {open}=require("node:fs/promises");
const {join}=require("node:path");
const {tmpdir}=require("node:os");
const testCommand="/test-timeweb";
async function claimTimewebTest(key){
 const tag=createHash("sha256").update(key).digest("hex");
 try{const file=await open(join(tmpdir(),"monteir-timeweb-once-"+tag),"wx",0o600);await file.close();return true;}
 catch(e){if(e.code==="EEXIST")return false;throw e;}
}
const url="https://openrouter.ai/api/v1/chat/completions";
const model="openrouter/free";
const paidUrl="https://api.timeweb.ai/v1/chat/completions";
const paidModel="openai/gpt-4.1-mini";
const validTimewebKey=key=>/^[A-Za-z0-9._~+\/=-]{16,512}$/.test(key);
const maxBody=48*1024;
const system="Ты MONTEIR AI, помощник внутри Telegram. Помогай с текстами, программированием, идеями, промптами для фото, объяснениями и планами. Отвечай на языке пользователя. Не выдавай планы за выполненные действия, не утверждай, что можешь открывать сайты, запускать код, генерировать изображения или музыкальные файлы. Не давай торговых сигналов. Не запрашивай пароли, токены или платёжные данные.";
const roles={writer:"Помоги с текстом.",developer:"Помоги с кодом и поясни, как проверить результат.",director:"Предложи идеи для фото и промпты.",mentor:"Объясни по шагам и приведи пример."};
function reply(res,status,data){
 res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
 res.end(JSON.stringify(data));
}
async function readBody(req){
 if(+req.headers["content-length"]>maxBody)throw 413;
 const chunks=[];let n=0;
 for await(const chunk of req){n+=chunk.length;if(n>maxBody)throw 413;chunks.push(chunk);}
 return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
function create({env=process.env,upstream=globalThis.fetch,now=Date.now,claimTest=claimTimewebTest}={}){
 let day="",total=0,timewebBusy=false,timewebCapped=false;
 const limits=new Map();
 function config(){
  const botToken=String(env.MONTEIR_BOT_TOKEN||"").trim(), key=String(env.MONTEIR_OPENROUTER_KEY||"").trim();
  const paid=env.MONTEIR_TIMEWEB_PUBLIC==="true", paidKey=String(env.MONTEIR_TIMEWEB_TEST_KEY||"").trim();
  const botReady=/^\d{5,20}:[A-Za-z0-9_-]{20,100}$/.test(botToken);
  return {botToken,key,paid,paidKey,botReady,enabled:botReady&&(paid?validTimewebKey(paidKey):/^sk-or-[A-Za-z\d_-]{16,}$/.test(key))};
 }
 function health(req,res){
  if(req.method!=="GET")return reply(res,405,{error:"method_not_allowed"});
  const {enabled,paid}=config();
  return reply(res,200,{status:enabled?"configured":"configuration_required",capabilities:{chat:enabled},...(paid?{provider:"timeweb",limits:{per_user:2,shared:10}}:{})});
 }
 async function testTimeweb(res,botToken,user){
  const key=String(env.MONTEIR_TIMEWEB_TEST_KEY||"").trim();
  if(!/^[A-Za-z0-9._~+\/=-]{16,512}$/.test(key))return reply(res,503,{error:"not_configured"});
  try{
   const member=await upstream("https://api.telegram.org/bot"+botToken+"/getChatMember",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:"@MONTEIR_AI",user_id:Number(user.id)}),
    redirect:"error",signal:AbortSignal.timeout(4500)
   });
   const result=await member.json();
   if(!member.ok||result?.ok!==true||result?.result?.status!=="creator"||result?.result?.user?.id!==Number(user.id))
    return reply(res,403,{error:"test_owner_required"});
  }catch{return reply(res,502,{error:"test_owner_unverified"});}
  try{
   if(!await claimTest(key))return reply(res,200,{reply:"Тест Timeweb уже запускался. Повторного платного запроса не было."});
  }catch{return reply(res,503,{error:"test_lock_unavailable"});}
  try{
   const result=await upstream("https://api.timeweb.ai/v1/chat/completions",{
    method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},
    body:JSON.stringify({model:"openai/gpt-4.1-mini",messages:[{role:"user",content:"Проверка соединения. Ответь только: «MONTEIR AI на связи»."}],max_tokens:24,stream:false}),
    redirect:"error",signal:AbortSignal.timeout(16000)
   });
   if(!result.ok)return reply(res,200,{reply:"Тест Timeweb: HTTP "+result.status+". Повторного запроса не было."});
   const data=await result.json(),answer=data?.choices?.[0]?.message?.content;
   if(typeof answer!=="string"||!answer.trim())return reply(res,200,{reply:"Тест Timeweb: модель вернула пустой ответ. Повторного запроса не было."});
   return reply(res,200,{reply:"Тест Timeweb: модель ответила. "+answer.trim().slice(0,200)});
  }catch{return reply(res,200,{reply:"Тест Timeweb: сервер не получил ответ. Автоматического повтора не было."});}
 }
 async function chat(req,res){
  if(req.method!=="POST")return reply(res,405,{error:"method_not_allowed"});
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"]||""))return reply(res,415,{error:"invalid_content_type"});
  const {botToken,key,paid,paidKey,botReady,enabled}=config();
  if(!botReady)return reply(res,503,{error:"not_configured"});
  let b;
  try {b=await readBody(req);}catch(e){return reply(res,e===413?413:400,{error:"invalid_body"});}
  if(!enabled&&(paid||b?.prompt!==testCommand))return reply(res,503,{error:"not_configured"});
  const user=verifyTelegramInitData(b?.initData,botToken);
  if(!user)return reply(res,401,{error:"telegram_auth_required"});
  if(b?.prompt===testCommand){
   if(paid)return reply(res,200,{reply:"Разовый тест завершён. Теперь можно написать обычное сообщение."});
   return testTimeweb(res,botToken,user);
  }
  const prompt=typeof b.prompt==="string"?b.prompt.trim():"";
  if(!prompt||prompt.length>(paid?800:4000))return reply(res,400,{error:"invalid_prompt"});
  const time=now(),today=new Date(time).toISOString().slice(0,10);
  if(day!==today){day=today;total=0;timewebCapped=false;limits.clear();}
  const quota=limits.get(user.id)||{n:0,at:0,window:0};
  if(time-quota.at>=60000){quota.at=time;quota.window=0;}
  if(paid&&timewebCapped)return reply(res,429,{error:"timeweb_budget"});
  if(paid&&total>=10)return reply(res,429,{error:"timeweb_shared_limit"});
  if((!paid&&total>=45)||quota.n>=(paid?2:15))return reply(res,429,{error:"daily_limit"});
  if(paid&&timewebBusy)return reply(res,429,{error:"timeweb_busy"});
  if(quota.window>=3)return reply(res,429,{error:"minute_limit"});
  total++;quota.n++;quota.window++;limits.set(user.id,quota);
  const role=Object.hasOwn(roles,b.role)?roles[b.role]:"";
  const history=Array.isArray(b.messages)?b.messages.slice(paid?-2:-6).filter(m=>["user","assistant"].includes(m?.role)&&typeof m.content==="string"&&m.content.trim()).map(m=>({role:m.role,content:m.content.trim().slice(0,paid?500:1800)})):[];
  const messages=[{role:"system",content:[system, role,b.mode==="agent"?"Дай план и конкретный первый шаг. Ничего не выполняй за пользователя.":""].filter(Boolean).join(" ")},...history,{role:"user",content:prompt}];
  if(paid){
   timewebBusy=true;
   try{
    const r=await upstream(paidUrl,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+paidKey},body:JSON.stringify({model:paidModel,messages,max_tokens:240,stream:false}),redirect:"error",signal:AbortSignal.timeout(16000)});
    if(r.status===402||r.status===429){timewebCapped=true;return reply(res,429,{error:"timeweb_budget"});}
    if(!r.ok)return reply(res,502,{error:"timeweb_unavailable",provider_status:r.status});
    const response=await r.json(),answer=response?.choices?.[0]?.message?.content;
    if(typeof answer!=="string"||!answer.trim())return reply(res,502,{error:"empty_reply"});
    return reply(res,200,{reply:answer.trim().slice(0,8000)});
   }catch(e){return reply(res,502,{error:e?.name==="TimeoutError"?"timeweb_timeout":"timeweb_unavailable"});}
   finally{timewebBusy=false;}
  }
  let r;
  try{
   r=await upstream(url,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({model,messages,max_tokens:900,provider:{max_price:{prompt:0,completion:0,request:0},data_collection:"deny"}}),redirect:"error",signal:AbortSignal.timeout(22000)});
  }catch(e){return reply(res,502,{error:e?.name==="TimeoutError"?"provider_timeout":"provider_connection"});}
  let data;
  try{data=await r.json();}catch(e){if(r.ok)return reply(res,502,{error:e?.name==="TimeoutError"?"provider_timeout":"invalid_provider_reply"});}
  const code=r.ok&&data?.error?Number(data.error.code):r.status;
  if(!r.ok||data?.error){
   if(code===429)return reply(res,429,{error:"provider_limit"});
   const errors={400:"provider_bad_request",401:"provider_key_rejected",402:"provider_credit_rejected",403:"provider_access_denied",404:"provider_route_unavailable",408:"provider_timeout",503:"provider_route_unavailable",504:"provider_timeout"};
   return reply(res,502,{error:errors[code]||"provider_unavailable",...(Number.isInteger(code)&&code>=400&&code<=599?{provider_status:code}:{})});
  }
  const answer=data?.choices?.[0]?.message?.content;
  if(typeof answer!=="string"||!answer.trim())return reply(res,502,{error:"empty_reply"});
  return reply(res,200,{reply:answer.trim().slice(0,14000)});
 }
 return {chat,health};
}
module.exports={create};
