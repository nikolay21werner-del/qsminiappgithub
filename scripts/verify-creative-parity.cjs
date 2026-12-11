"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const reels=require("../api/ai/reels");
const refs=require("../lib/nexus/referrals");
const TOKEN="test-token", UID=101, webhook="fixture-webhook";
function init(id=UID){
 const f={auth_date:String(Math.floor(Date.now()/1000)),signature:"fixture",user:JSON.stringify({id})};
 const s=Object.keys(f).sort().map(k=>k+"="+f[k]).join("\n");
 const secret=crypto.createHmac("sha256","WebAppData").update(TOKEN).digest();
 return new URLSearchParams({...f,hash:crypto.createHmac("sha256",secret).update(s).digest("hex")}).toString();
}
function call(handler,body,method="POST"){
 return new Promise((ok,no)=>{const res={statusCode:200,setHeader(){},end(s){ok({status:this.statusCode,d:JSON.parse(s)});}};
 Promise.resolve(handler({body,method,headers:{"content-type":"application/json"}},res)).catch(no);});
}
test("quoted professional media modes: no user files or prompt in estimate",async()=>{
 const env={...process.env}, native=global.fetch;
 try{
  Object.assign(process.env,{TELEGRAM_BOT_TOKEN:TOKEN,FAL_KEY:"test-key",NEXUS_MEDIA_ENABLED:"true",
  NEXUS_MEDIA_TELEGRAM_IDS:String(UID),NEXUS_REELS_ENABLED:"true",NEXUS_REELS_MAX_ESTIMATE_USD:"5"});
  let last, writes=0, estimates=0;
  global.fetch=async (u,o)=>{
   const data=JSON.parse(o.body);
   if(u.startsWith("https://api.fal.ai/")){
    estimates++;assert.ok(!o.body.includes("data:")&&!o.body.includes("private custom prompt"));
    return {ok:true,status:200,json:async()=>({items:[{status:"complete",cost_subtotal:".50"}]})};
   }
   assert.ok(u.startsWith("https://queue.fal.run/"));writes++;last={u,data};
   return {ok:true,status:200,json:async()=>({request_id:"00000000-0000-4000-8000-000000000001"})};
  };
  function c(body){return call(reels,{...body,initData:init()});}
  async function send(mode,body={}){
   const q=await c({action:"quote",...mode});assert.equal(q.status,200);
   const v=await c({action:"submit",...mode,...body,quote:q.d.quote,prompt:"private custom prompt"});assert.equal(v.status,202,JSON.stringify(v.d));
   return q.d.quote;
  }
  const jpg="data:image/jpeg;base64,"+Buffer.from([255,216,255,...Array(17).fill(1)]).toString("base64");
  const mp4="data:video/mp4;base64,"+Buffer.from([0,0,0,20,102,116,121,112,...Array(12).fill(0)]).toString("base64");
  const mp3="data:audio/mpeg;base64,"+Buffer.from("ID3abcdefghijklmno").toString("base64");
  await send({step:"portrait",model:"sunburst",ratio:"1:1",refs:2},{images:[jpg,jpg]});assert.equal(last.data.image_urls.length,2);assert.equal(last.data.image_size,"square_hd");
  const price=await send({step:"textvideo",ratio:"16:9",seconds:8,aud:true});assert.equal(last.data.generate_audio,true);assert.equal(last.data.aspect_ratio,"16:9");
  const mismatch=await c({action:"submit",step:"textvideo",seconds:8,aud:false,ratio:"16:9",quote:price,prompt:"private custom prompt"});assert.equal(mismatch.status,409);
  await send({step:"refvideo",mask:7,seconds:5,aud:true},{refImage:jpg,refVideo:mp4,refAudio:mp3});
  assert.equal(last.data.video_urls[0],mp4);assert.equal(last.data.audio_urls[0],mp3);
  await send({step:"textimage",model:"nano",ratio:"9:16"});
  assert.match(last.u,/\/google\/nano-banana-3$/);assert.equal(last.data.aspect_ratio,"9:16");
  await send({step:"music",vocals:true},{lyrics:"A short local test lyric for verification."});
  assert.equal(last.data.is_instrumental,false);
  assert.match(last.data.lyrics,/local test lyric/);
  assert.deepEqual([estimates,writes],[5,5]);
 }finally{process.env=env;global.fetch=native;}
});
test("invite codes require Telegram identity and first-start deduplication; no rewards",async()=>{
 const env={...process.env}, native=global.fetch;
 try{
  Object.assign(process.env,{TELEGRAM_BOT_TOKEN:TOKEN,QSI_BOT_WEBHOOK_SECRET:webhook,NEXUS_REFERRAL_SECRET:"a".repeat(36),
    UPSTASH_REDIS_REST_TOKEN:"fixture",UPSTASH_REDIS_REST_URL:"https://test-db.upstash.io/",NEXUS_REFERRALS_ENABLED:"true"});
  const data=new Map(), codes=[];
  global.fetch=async (url,opt)=>{
   assert.equal(url,"https://test-db.upstash.io/");const x=JSON.parse(opt.body);let result;
   if(x[0]==="SET"){data.set(x[1],x[2]);codes.push(x[1]);result="OK";}
   if(x[0]==="GET")result=data.get(x[1])??null;
   if(x[0]==="EVAL"){
    assert.match(x[1],/EXISTS/);const [, , ,seen, code,,client]=x;
    const inviter=data.get(code);result=0;
    if(!data.has(seen)){
      data.set(seen,"1");
      if(inviter&&inviter!==client){const k="qn:refer:v1:count:"+inviter;data.set(k,(data.get(k)||0)+1);result=1;}
    }
   }
   return {ok:true,json:async()=>({result})};
  };
  assert.equal((await call(refs.handle,{action:"invite"})).status,401);
  const a=await call(refs.handle,{action:"invite",initData:init()});assert.equal(a.status,200);assert.equal(a.d.rewardsEnabled,false);
  const slug=new URL(a.d.link).searchParams.get("start");assert.match(slug,/^ref_[a-zA-Z0-9_-]{20}$/);
  assert.equal(await refs.recordStart("/start "+slug,{id:808},"wrong"),false);
  assert.equal(await refs.recordStart("/start "+slug,{id:UID},webhook),false);
  assert.equal(await refs.recordStart("/start "+slug,{id:808},webhook),true);
  assert.equal(await refs.recordStart("/start "+slug,{id:808},webhook),false);
  assert.equal((await call(refs.handle,{action:"status",initData:init()})).d.count,1);
  assert.equal(codes.length,1);
 }finally{process.env=env;global.fetch=native;}
});

const stars=require("../lib/nexus/stars-test");
test("Stars test wallet uses the isolated API and credits a valid invoice only once",async()=>{
 const env={...process.env}, native=global.fetch;
 try{
  Object.assign(process.env,{NEXUS_STARS_TEST_ENABLED:"true",NEXUS_STARS_TEST_BOT_TOKEN:"123:test-token",
    NEXUS_STARS_TEST_WEBHOOK_SECRET:"test-secret-safe-padding-123",NEXUS_STARS_TEST_TELEGRAM_IDS:String(UID),
    TELEGRAM_BOT_TOKEN:"456:production-fake",BOT_TOKEN:"",UPSTASH_REDIS_REST_TOKEN:"fixture",
    UPSTASH_REDIS_REST_URL:"https://test-db.upstash.io/"});
  const data=new Map(), answers=[];let invoice;
  global.fetch=async (url,opt)=>{
   const x=JSON.parse(opt.body);let result;
   if(url==="https://test-db.upstash.io/"){
    if(x[0]==="GET")result=data.get(x[1])??null;
    if(x[0]==="SET"){data.set(x[1],x[2]);result="OK";}
    if(x[0]==="EVAL"){
     const [, , ,order,hold,used,balance,row,credits]=x;
     result=0;
     if(data.get(order)===row&&data.get(hold)===row&&!data.has(used)){
      data.set(used,"1");data.set(balance,(data.get(balance)||0)+credits);result=1;
     }
    }
   }else{
    assert.match(url,/^https:\/\/api\.telegram\.org\/bot123:test-token\/test\//);
    if(url.endsWith("/createInvoiceLink")){invoice=x;result="https://t.me/$local_test";assert.equal(x.currency,"XTR");}
    if(url.endsWith("/answerPreCheckoutQuery")){answers.push(x);result=true;}
   }
   return {ok:true,json:async()=>({ok:true,result})};
  };
  const secret=crypto.createHmac("sha256","WebAppData").update("123:test-token").digest();
  const values={auth_date:String(Math.floor(Date.now()/1000)),signature:"fixture",user:JSON.stringify({id:UID})};
  const bits=Object.keys(values).sort().map(k=>k+"="+values[k]).join("\n");
  const sign=crypto.createHmac("sha256",secret).update(bits).digest("hex");
  const ident=new URLSearchParams({...values,hash:sign}).toString();
  const request=(h,body,header)=>new Promise((resolve,reject)=>{
    const res={statusCode:200,setHeader(){},end(s){resolve({status:this.statusCode,d:JSON.parse(s)});}};
    Promise.resolve(h({method:"POST",body,headers:{"x-telegram-bot-api-secret-token":header}},res)).catch(reject);
  });
  const a=await request(stars.invoice,{action:"invoice",pack:"test-pack",initData:ident});
  assert.equal(a.d.sandboxOnly,true);
  assert.equal(a.d.link,"https://t.me/$local_test");
  const actual={from:{id:UID},currency:"XTR",total_amount:invoice.prices[0].amount,invoice_payload:invoice.payload};
  await request(stars.webhook,{pre_checkout_query:{...actual,id:"bad",total_amount:1}},process.env.NEXUS_STARS_TEST_WEBHOOK_SECRET);
  await request(stars.webhook,{pre_checkout_query:{...actual,id:"good"}},process.env.NEXUS_STARS_TEST_WEBHOOK_SECRET);
  assert.deepEqual(answers.map(x=>x.ok),[false,true]);
  const paid={message:{from:{id:UID},successful_payment:actual}};
  assert.equal((await request(stars.webhook,paid,"wrong-secret")).status,401);
  await request(stars.webhook,paid,process.env.NEXUS_STARS_TEST_WEBHOOK_SECRET);
  await request(stars.webhook,paid,process.env.NEXUS_STARS_TEST_WEBHOOK_SECRET);
  assert.equal((await request(stars.invoice,{action:"balance",initData:ident})).d.credits,10);
 }finally{process.env=env;global.fetch=native;}
});
