"use strict";
// Intentionally uses the isolated Telegram test server only. Production checkout is not implemented.
const {randomUUID,timingSafeEqual}=require("node:crypto");
const {telegramUser,reserve,send}=require("./media-common");
const orders=new Map();
const PAYLOAD=/^qn_test_[a-f0-9]{32}$/;
const PACK=Object.freeze({id:"test-pack",title:"Тестовый пакет Nexus",stars:10,credits:10});
const LUA=[
 "local row=redis.call('GET',KEYS[1])",
 "if not row or row~=ARGV[1] then return 0 end",
 "if redis.call('GET',KEYS[2])~=ARGV[1] then return 0 end",
 "if not redis.call('SET',KEYS[3],'1','NX','EX',86400) then return 0 end",
 "redis.call('INCRBY',KEYS[4],ARGV[2])",
 "return 1"
].join("\n");
function cfg(){
 const token=process.env.NEXUS_STARS_TEST_BOT_TOKEN||"";
 const secret=process.env.NEXUS_STARS_TEST_WEBHOOK_SECRET||"";
 const redis=process.env.UPSTASH_REDIS_REST_TOKEN||"";
 const testers=String(process.env.NEXUS_STARS_TEST_TELEGRAM_IDS||"").split(",").filter(x=>/^[1-9]\d{0,15}$/.test(x.trim())).map(x=>x.trim());
 let url;
 try{const u=new URL(process.env.UPSTASH_REDIS_REST_URL||"");
  if(u.protocol==="https:"&&/^[a-z0-9-]+\.upstash\.io$/i.test(u.hostname)&&u.pathname==="/"&&!u.port&&!u.search&&!u.hash&&!u.username&&!u.password)url=u.href;}catch{}
 return {enabled:process.env.NEXUS_STARS_TEST_ENABLED==="true"&&/^\d+:[a-zA-Z0-9_-]+$/.test(token)&&
     token!==process.env.TELEGRAM_BOT_TOKEN&&token!==process.env.BOT_TOKEN&&secret.length>=24&&Boolean(url&&redis&&testers.length),
     token,secret,redis,url,testers};
}
const order=p=>"qn:stars:test:order:"+p, hold=p=>"qn:stars:test:hold:"+p,
 used=p=>"qn:stars:test:paid:"+p, balance=u=>"qn:stars:test:balance:"+u;
function scope(req,input){try{return new URL(req.url||"/","https://nexus.invalid").searchParams.get("view")===input;}catch{return false;}}
function validSecret(a,b){
 if(typeof b!=="string"||!a||a.length!==b.length)return false;
 const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);
}
function bodyOf(req){
 if(Number(req.headers?.["content-length"])>64000)return null;
 try{const d=typeof req.body==="string"&&req.body.length<=64000?JSON.parse(req.body):req.body;
  return d&&typeof d==="object"&&!Array.isArray(d)?d:null;}catch{return null;}
}
async function request(url,headers,body){
 const r=await fetch(url,{method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(4500),headers:{"Content-Type":"application/json",...headers},body:JSON.stringify(body)});
 if(!r.ok)throw Error("test_service_unavailable");
 const d=await r.json();if(d.error||d.ok===false||!Object.hasOwn(d,"result"))throw Error("test_service_unavailable");
 return d.result;
}
const db=(c,v)=>request(c.url,{Authorization:"Bearer "+c.redis},v);
const tg=(c,method,p)=>request("https://api.telegram.org/bot"+c.token+"/test/"+method,{},p);
async function invoice(req,res){
 const c=cfg();
 if(req.method==="GET")return send(res,200,{enabled:c.enabled,sandboxOnly:true});
 if(req.method!=="POST")return send(res,405,{error:"method_not_allowed"});
 if(!c.enabled)return send(res,404,{error:"test_stars_not_enabled"});
 const b=bodyOf(req), user=telegramUser(b?.initData,c.token);
 if(!user||!c.testers.includes(user))return send(res,403,{error:"test_account_required"});
 try{
  if(b.action==="balance"){
   const n=Number(await db(c,["GET",balance(user)])||0);return send(res,200,{credits:Number.isSafeInteger(n)&&n>=0?n:0,pack:PACK,sandboxOnly:true});
  }
  if(b.action!=="invoice"||b.pack!==PACK.id)return send(res,400,{error:"invalid_test_package"});
  if(!reserve(orders,user,3,20,Date.now()))return send(res,429,{error:"test_invoice_limited"});
  const payload="qn_test_"+randomUUID().replace(/-/g,""), row=JSON.stringify({user,stars:PACK.stars,credits:PACK.credits});
  await db(c,["SET",order(payload),row,"EX",86400]);
  const link=await tg(c,"createInvoiceLink",{title:PACK.title,description:"Только тестовые Stars, реальные средства не списываются.",payload,currency:"XTR",provider_token:"",prices:[{label:PACK.title,amount:PACK.stars}]});
  if(typeof link!=="string"||!/^https:\/\/t\.me\/(?:\$[A-Za-z0-9_-]+|invoice\/[A-Za-z0-9_-]+)$/.test(link))throw Error("invalid_test_invoice");
  return send(res,200,{link,sandboxOnly:true});
 }catch{return send(res,503,{error:"test_service_unavailable"});}
}
async function webhook(req,res){
 const c=cfg();
 if(req.method!=="POST")return send(res,405,{error:"method_not_allowed"});
 if(!c.enabled)return send(res,404,{error:"test_stars_not_enabled"});
 if(!validSecret(c.secret,req.headers?.["x-telegram-bot-api-secret-token"]))return send(res,401,{error:"invalid_test_webhook"});
 const update=bodyOf(req);
 if(!update)return send(res,400,{error:"invalid_test_update"});
 const q=update.pre_checkout_query, msg=update.message;
 const p=q||msg?.successful_payment;
 if(!p)return send(res,200,{ok:true});
 const payload=p.invoice_payload, user=String((q?.from||msg?.from)?.id||"");
 try{
  const row=PAYLOAD.test(String(payload||""))?await db(c,["GET",order(payload)]):null;
  const entry=typeof row==="string"?JSON.parse(row):null;
  const valid=entry&&entry.user===user&&c.testers.includes(user)&&p.currency==="XTR"&&p.total_amount===entry.stars;
  if(q){
   if(valid)await db(c,["SET",hold(payload),row,"EX",86400]);
   await tg(c,"answerPreCheckoutQuery",{pre_checkout_query_id:q.id,ok:Boolean(valid),...(valid?{}:{error_message:"Тестовый заказ не найден. Открой новый счёт."})});
  }else if(valid)await db(c,["EVAL",LUA,4,order(payload),hold(payload),used(payload),balance(user),row,entry.credits]);
  return send(res,200,{ok:true});
 }catch{return send(res,503,{error:"test_service_unavailable"});}
}
module.exports={scope,invoice,webhook};
