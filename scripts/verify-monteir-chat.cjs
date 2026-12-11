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
test("only owner can explicitly trigger one small Timeweb test; no user content forwarded",async()=>{
 const calls=[];let used=false;
 const app=create({env:{MONTEIR_BOT_TOKEN:token,MONTEIR_TIMEWEB_TEST_KEY:"dummy-timeweb-not-a-secret"},claimTest:async()=>{if(used)return false;used=true;return true;},upstream:async(url,request)=>{
  assert.equal(request.redirect,"error");const data=JSON.parse(request.body);calls.push({url,data});
  if(url.endsWith("/getChatMember"))return Response.json({ok:true,result:{status:data.user_id===42?"creator":"member",user:{id:data.user_id}}});
  return Response.json({choices:[{message:{content:"MONTEIR AI на связи"}}]});
 }});
 const server=http.createServer(app.chat);
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 try{
  const post=payload=>fetch("http://127.0.0.1:"+server.address().port,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  assert.equal((await post({prompt:"/test-timeweb"})).status,401);
  assert.equal((await post({prompt:"обычный чат",initData:signed(42)})).status,503);
  assert.equal((await post({prompt:"/test-timeweb",initData:signed(33)})).status,403);
  const a=await post({prompt:"/test-timeweb",initData:signed(42),messages:[{role:"user",content:"Never forward my text"}]});
  assert.match((await a.json()).reply,/модель ответила/);
  const b=await post({prompt:"/test-timeweb",initData:signed(42)});
  assert.match((await b.json()).reply,/Повторного платного запроса не было/);
  const paid=calls.filter(x=>x.url==="https://api.timeweb.ai/v1/chat/completions");
  assert.equal(paid.length,1);assert.equal(paid[0].data.max_tokens,24);
  assert.equal(paid[0].data.model,"openai/gpt-4.1-mini");
  assert(!JSON.stringify(paid).includes("Never forward"));
 }finally{server.close();}
});
test("public Timeweb chat accepts signed visitors, enforces both caps and forwards no Telegram data",async()=>{
 const paid=[];
 const app=create({env:{MONTEIR_BOT_TOKEN:token,MONTEIR_TIMEWEB_PUBLIC:"true",MONTEIR_TIMEWEB_TEST_KEY:"dummy-timeweb-not-a-secret"},upstream:async(url,request)=>{
  assert.equal(url,"https://api.timeweb.ai/v1/chat/completions");
  paid.push(JSON.parse(request.body));
  return Response.json({choices:[{message:{content:"Обычный ответ"}}]});
 }});
 const server=http.createServer((q,s)=>q.url==="/health"?app.health(q,s):app.chat(q,s));
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 try{
  const base="http://127.0.0.1:"+server.address().port;
  const post=b=>fetch(base+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});
  const health=await (await fetch(base+"/health")).json();
  assert.equal(health.provider,"timeweb");assert.equal(health.capabilities.chat,true);
  assert.equal((await post({prompt:"Без подписи"})).status,401);
  assert.equal((await post({prompt:"x".repeat(801),initData:signed(11)})).status,400);
  assert.equal((await post({prompt:"/test-timeweb",initData:signed(11)})).status,200);
  assert.equal(paid.length,0);
  for(let id=11;id<=15;id++)for(let n=0;n<2;n++){
   const r=await post({prompt:"Нормальный запрос",initData:signed(id),messages:[{role:"user",content:"x".repeat(1000)}]});
   assert.equal((await r.json()).reply,"Обычный ответ");
   if(id===11&&n===1){
    const limit=await post({prompt:"Третий запрос",initData:signed(id)});
    assert.equal(limit.status,429);assert.equal((await limit.json()).error,"daily_limit");
   }
  }
  assert.equal((await post({prompt:"Общий лимит",initData:signed(16)})).status,429);
  assert.equal(paid.length,10);
  assert.equal(paid[0].max_tokens,240);assert.equal(paid[0].messages[1].content.length,500);
  assert(!JSON.stringify(paid).includes("Never forward"));
  assert.equal(paid[0].model,"openai/gpt-4.1-mini");
 }finally{server.close();}
});
