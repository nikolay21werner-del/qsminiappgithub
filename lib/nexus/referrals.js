"use strict";
const {hmac,telegramUser,reserve,send}=require("./media-common");
const TTL=180*24*60*60, USER=/^[1-9]\d{0,15}$/, CODE=/^[a-zA-Z0-9_-]{20}$/;
const calls=new Map();
const START_LUA=[
 "if redis.call('EXISTS',KEYS[1])==1 then return 0 end",
 "local inviter = nil",
 "if ARGV[1]~='' then inviter=redis.call('GET',KEYS[2]) end",
 "redis.call('SET',KEYS[1],'1','EX',ARGV[3])",
 "if not inviter or inviter==ARGV[2] or not string.match(inviter,'^[1-9]%d*$') or string.len(inviter)>16 then return 0 end",
 "local key='qn:refer:v1:count:'..inviter",
 "redis.call('INCR',key)",
 "redis.call('EXPIRE',key,ARGV[3])",
 "return 1"
].join("\n");
function settings(){
 const token=process.env.TELEGRAM_BOT_TOKEN||process.env.BOT_TOKEN||"";
 const secret=process.env.NEXUS_REFERRAL_SECRET||"";
 const credential=process.env.UPSTASH_REDIS_REST_TOKEN||"";
 const webhook=process.env.QSI_BOT_WEBHOOK_SECRET||"";
 let url=null;
 try{
  const v=new URL(process.env.UPSTASH_REDIS_REST_URL||"");
  if(v.protocol==="https:"&&/^[a-z0-9-]+\.upstash\.io$/i.test(v.hostname)&&v.pathname==="/"&&!v.port&&!v.username&&!v.password&&!v.search&&!v.hash)url=v.href;
 }catch{}
 return {enabled:process.env.NEXUS_REFERRALS_ENABLED==="true"&&Boolean(token&&credential&&webhook&&url&&secret.length>=32), token,secret,credential,webhook,url};
}
async function db(setup,args){
 const resp=await fetch(setup.url,{method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(3500),
   headers:{Authorization:"Bearer "+setup.credential,"Content-Type":"application/json"},body:JSON.stringify(args)});
 if(!resp.ok)throw Error("referrals_unavailable");
 const data=await resp.json();if(!Object.hasOwn(data,"result")||data.error)throw Error("referrals_unavailable");
 return data.result;
}
const codeKey=key=>"qn:refer:v1:code:"+key;
const countKey=id=>"qn:refer:v1:count:"+id;
function verifyScope(req){
 try{return new URL(req.url||"/","https://nexus.invalid").searchParams.get("view")==="referrals";}catch{return false;}
}
async function handle(req,res){
 const setup=settings();
 if(req.method==="GET")return send(res,200,{enabled:setup.enabled,rewardsEnabled:false});
 if(req.method!=="POST")return send(res,405,{error:"method_not_allowed"});
 if(!setup.enabled)return send(res,503,{error:"referrals_not_enabled"});
 if(!/^application\/json(?:\s*;|$)/i.test(String(req.headers?.["content-type"]||"")))return send(res,415,{error:"json_required"});
 if(Number(req.headers?.["content-length"])>24000)return send(res,413,{error:"payload_too_large"});
 let body=req.body;
 if(typeof body==="string"){
  if(body.length>24000)return send(res,413,{error:"payload_too_large"});
  try{body=JSON.parse(body);}catch{return send(res,400,{error:"invalid_json"});}
 }
 const user=telegramUser(body?.initData,setup.token);
 if(!user)return send(res,401,{error:"telegram_required"});
 if(!reserve(calls,user,8,90,Date.now()))return send(res,429,{error:"too_many_requests"});
 try{
  if(body.action==="status"){
   const n=Number(await db(setup,["GET",countKey(user)])||0);
   return send(res,200,{count:Number.isSafeInteger(n)&&n>=0?n:0,rewardsEnabled:false});
  }
  if(body.action!=="invite")return send(res,400,{error:"invalid_action"});
  const code=hmac(setup.secret,"QN invite v1:"+user).toString("base64url").slice(0,20);
  // Only the authenticated account can create its invite. The Telegram ID is never embedded in the link.
  await db(setup,["SET",codeKey(code),user,"EX",TTL]);
  return send(res,200,{link:"https://t.me/QUANTSIGNAL_AI_BOT?start=ref_"+code,expiresDays:180,rewardsEnabled:false});
 }catch{return send(res,503,{error:"referrals_unavailable"});}
}
async function recordStart(text,from,secretHeader){
 const setup=settings();
 if(!setup.enabled||typeof secretHeader!=="string"||!secretHeader||secretHeader!==setup.webhook||
    !Number.isSafeInteger(from?.id)||!USER.test(String(from.id))||from.is_bot===true)return false;
 const match=typeof text==="string"?text.trim().match(/^\/start(?:@[a-zA-Z0-9_]+)?(?:\s+([a-zA-Z0-9_-]{1,64}))?$/):null;
 if(!match)return false;
 const raw=(match[1]||"").startsWith("ref_")?match[1].slice(4):"";
 const code=CODE.test(raw)?raw:"";
 try{
  const inbound=String(from.id);
  return Number(await db(setup,["EVAL",START_LUA,2,"qn:refer:v1:seen:"+inbound,codeKey(code||"none"),code,inbound,TTL]))===1;
 }catch{return false;}
}
module.exports={handle,recordStart,verifyScope};
