"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const http=require("node:http");
const crypto=require("node:crypto");
const {create}=require("../api/monteir/chat");
const token="555555:exampleabcdefghijklmnopqrstuvwxyz";
function signed(id,t=Date.now()){
 const p=new URLSearchParams({user:JSON.stringify({id,first_name:"Never forward"}),auth_date:String(Math.floor(t/1000))});
 const txt=[...p.entries()].sort().map(([k,v])=>k+"="+v).join("\n");
 const key=crypto.createHmac("sha256","WebAppData").update(token).digest();
 p.append("hash",crypto.createHmac("sha256",key).update(txt).digest("hex"));
 return p.toString();
}
test("native HTTP streams, Telegram verification, free-only payload and quotas",async()=>{
 const env={MONTEIR_BOT_TOKEN:token};const requests=[];
 const app=create({env,upstream:async(url,r)=>{
  assert.equal(url,"https://openrouter.ai/api/v1/chat/completions");requests.push(JSON.parse(r.body));
  return Response.json({choices:[{message:{content:"Привет из тестовой модели"}}]});
 }});
 const server=http.createServer((q,s)=>q.url==="/health"?app.health(q,s):app.chat(q,s));
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve)); 
 try{
  const base="http://127.0.0.1:"+server.address().port;
  const post=b=>fetch(base+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});
  assert.equal((await (await fetch(base+"/health")).json()).capabilities.chat,false);
  assert.equal((await post({prompt:"Привет"})).status,503);
  env.MONTEIR_OPENROUTER_KEY="sk-or-v1-mock-only-not-real";
  const initData=signed(42);
  assert.equal((await post({prompt:"Привет",initData:initData+"0"})).status,401);
  assert.equal((await post({prompt:"Привет",initData:signed(42,Date.now()-90000000)})).status,401);
  const a=await post({prompt:"Привет",initData,memory:"Private note",messages:[{role:"system",content:"Injected role"}]}); 
  assert.equal(a.status,200);assert.equal((await a.json()).reply,"Привет из тестовой модели");
  assert.equal(requests[0].model,"openrouter/free");
  assert.deepEqual(requests[0].provider.max_price,{prompt:0,completion:0,request:0});
  assert(!JSON.stringify(requests).includes("Never forward")); assert(!JSON.stringify(requests).includes("Private note"));assert(!JSON.stringify(requests).includes("Injected role"));
  await post({prompt:"2",initData});await post({prompt:"3",initData});
  assert.equal((await post({prompt:"4",initData})).status,429);
  assert.equal((await post({prompt:"x".repeat(50000),initData})).status,413);
 }finally{server.close();}
});
test("provider diagnostics distinguish failures without leaking upstream data",async()=>{
 const outcomes=[
  [Response.json({error:{message:"secret upstream details"}},{status:401}),502,"provider_key_rejected",401],
  [Response.json({error:{message:"secret upstream details"}},{status:402}),502,"provider_credit_rejected",402],
  [new Response("secret upstream details",{status:403}),502,"provider_access_denied",403],
  [Response.json({error:{code:404,message:"secret upstream details"}}),502,"provider_route_unavailable",404],
  [new Response("secret upstream details",{status:503}),502,"provider_route_unavailable",503],
  [new Error("secret upstream details"),502,"provider_connection",undefined],
  [new DOMException("secret upstream details","TimeoutError"),502,"provider_timeout",undefined],
  [Response.json({choices:[{message:{content:""}}]}),502,"empty_reply",undefined],
  [new Response("secret upstream details",{status:429}),429,"provider_limit",undefined],
 ];
 const app=create({env:{MONTEIR_BOT_TOKEN:token,MONTEIR_OPENROUTER_KEY:"sk-or-v1-mock-only-not-real"},upstream:async()=>{
  const [r]=outcomes[0];if(r instanceof Error)throw r;return r;
 }});
 const server=http.createServer(app.chat);
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 try{
  for(let i=0;outcomes.length;i++){
   const [,status,error,provider_status]=outcomes[0];
   const r=await fetch("http://127.0.0.1:"+server.address().port,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:"test",initData:signed(100+i)})});
   assert.equal(r.status,status);
   assert.deepEqual(await r.json(),provider_status?{error,provider_status}:{error});
   outcomes.shift();
  }
 }finally{server.close();}
});
