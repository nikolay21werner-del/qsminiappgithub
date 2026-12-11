"use strict";

const {verifyTelegramInitData}=require("../ai/nexus");
const url="https://openrouter.ai/api/v1/chat/completions";
const model="openrouter/free";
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
function create({env=process.env,upstream=globalThis.fetch,now=Date.now}={}){
 let day="",total=0;
 const limits=new Map();
 function config(){
  const botToken=String(env.MONTEIR_BOT_TOKEN||"").trim(), key=String(env.MONTEIR_OPENROUTER_KEY||"").trim();
  return {botToken,key,enabled:/^\d{5,20}:[A-Za-z0-9_-]{20,100}$/.test(botToken)&&/^sk-or-[A-Za-z\d_-]{16,}$/.test(key)};
 }
 function health(req,res){
  if(req.method!=="GET")return reply(res,405,{error:"method_not_allowed"});
  const {enabled}=config();
  return reply(res,200,{status:enabled?"configured":"configuration_required",capabilities:{chat:enabled}});
 }
 async function chat(req,res){
  if(req.method!=="POST")return reply(res,405,{error:"method_not_allowed"});
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"]||""))return reply(res,415,{error:"invalid_content_type"});
  const {botToken,key,enabled}=config();
  if(!enabled)return reply(res,503,{error:"not_configured"});
  let b;
  try {b=await readBody(req);}catch(e){return reply(res,e===413?413:400,{error:"invalid_body"});}
  const user=verifyTelegramInitData(b?.initData,botToken);
  if(!user)return reply(res,401,{error:"telegram_auth_required"});
  const prompt=typeof b.prompt==="string"?b.prompt.trim():"";
  if(!prompt||prompt.length>4000)return reply(res,400,{error:"invalid_prompt"});
  const time=now(),today=new Date(time).toISOString().slice(0,10);
  if(day!==today){day=today;total=0;limits.clear();}
  const quota=limits.get(user.id)||{n:0,at:0,window:0};
  if(time-quota.at>=60000){quota.at=time;quota.window=0;}
  if(total>=45||quota.n>=15)return reply(res,429,{error:"daily_limit"});
  if(quota.window>=3)return reply(res,429,{error:"minute_limit"});
  total++;quota.n++;quota.window++;limits.set(user.id,quota);
  const role=Object.hasOwn(roles,b.role)?roles[b.role]:"";
  const history=Array.isArray(b.messages)?b.messages.slice(-6).filter(m=>["user","assistant"].includes(m?.role)&&typeof m.content==="string"&&m.content.trim()).map(m=>({role:m.role,content:m.content.trim().slice(0,1800)})):[];
  const messages=[{role:"system",content:[system, role,b.mode==="agent"?"Дай план и конкретный первый шаг. Ничего не выполняй за пользователя.":""].filter(Boolean).join(" ")},...history,{role:"user",content:prompt}];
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
