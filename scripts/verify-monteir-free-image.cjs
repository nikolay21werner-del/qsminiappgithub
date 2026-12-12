"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const http=require("node:http");
const {hmac}=require("../lib/nexus/media-common");
const {create}=require("../api/monteir/free-image");
const cfg={MONTEIR_CF_IMAGE_FREE:"true",MONTEIR_CF_ACCOUNT_ID:"a".repeat(32),MONTEIR_CF_IMAGE_TOKEN:"not-a-real-token-0000000",MONTEIR_CF_IMAGE_OWNER:"123",MONTEIR_BOT_TOKEN:"123456:some-fake-telegram-token"};
const png="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jC1sAAAAASUVORK5CYII=";
const now=Date.now();
function init(id){
 const p=new URLSearchParams({auth_date:String(Math.floor(now/1000)),user:JSON.stringify({id})});
 p.set("hash",hmac(hmac("WebAppData",cfg.MONTEIR_BOT_TOKEN),[...p].map(([k,v])=>k+"="+v).join("\n")).toString("hex"));
 return p.toString();
}
async function host(t,opts){
 const s=http.createServer(create({now:()=>now,...opts}));
 await new Promise(resolve=>s.listen(0,"127.0.0.1",resolve));
 t.after(()=>s.close());
 return (payload)=>fetch("http://127.0.0.1:"+s.address().port+"/api/monteir/free-image",payload===undefined?{}:{
  method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)
 });
}
test("disabled without explicit Free activation; no upstream requests",async t=>{
 let requests=0;
 const req=await host(t,{env:{...cfg,MONTEIR_CF_IMAGE_FREE:"false"},transport:()=>{requests++;}});
 assert.deepEqual(await (await req()).json(),{enabled:false});
 assert.equal((await req({initData:init(123),prompt:"Зима"})).status,503);
 assert.equal(requests,0);
});
test("signed owner only: fixed safe payload, one call, parsed raster, no token returned",async t=>{
 let requests=0;
 const req=await host(t,{env:cfg,transport:async (url,opts)=>{
  requests++;
  assert.equal(url,"https://api.cloudflare.com/client/v4/accounts/"+cfg.MONTEIR_CF_ACCOUNT_ID+"/ai/run/@cf/black-forest-labs/flux-2-klein-4b");
  assert.equal(opts.redirect,"error");
  assert.equal(opts.headers.Authorization,"Bearer "+cfg.MONTEIR_CF_IMAGE_TOKEN);
  assert.deepEqual(Object.fromEntries(opts.body),{prompt:"Зимний лес",width:"1024",height:"1024"});
  return Response.json({success:true,result:{image:png}});
 }});
 assert.deepEqual(await (await req()).json(),{enabled:true});
 assert.equal((await req({prompt:"Зимний лес"})).status,401);
 assert.equal((await req({initData:init(321),prompt:"Зимний лес"})).status,403);
 assert.equal((await req({initData:init(123),prompt:" "})).status,400);
 assert.equal(requests,0);
 const body={initData:init(123),prompt:"Зимний лес",width:1920,input_image_0:"not-sent"};
 const [a,b]=await Promise.all([req(body),req(body)]);
 assert.deepEqual([a.status,b.status].sort(),[200,429]);
 assert.deepEqual(await (a.ok?a:b).json(),{mimeType:"image/png",image:png});
 assert.equal(requests,1);
});
test("personal theme ID also authorizes image pilot when photo owner is unset",async t=>{
 const req=await host(t,{env:{...cfg,MONTEIR_CF_IMAGE_OWNER:undefined,MONTEIR_AURORA_OWNER_ID:"123"},
  transport:async()=>Response.json({success:true,result:{image:png}})});
 assert.equal((await req({initData:init(321),prompt:"Зимний лес",model:"schnell"})).status,403);
 assert.equal((await req({initData:init(123),prompt:"Зимний лес",model:"schnell"})).status,200);
});
test("quota failure stops, does not retry or fall back",async t=>{
 let requests=0;
 const req=await host(t,{env:cfg,transport:async()=>{requests++;return new Response("private", {status:429});}});
 const body={initData:init(123),prompt:"Зимний лес"};
 const r=await req(body);
 assert.equal(r.status,429);
 assert.deepEqual(await r.json(),{error:"cloudflare_rejected"});
 assert.equal((await req(body)).status,429);
 assert.equal(requests,1);
});

test("photo screen shows a downloadable raster on the mock response and no paid fallback when disabled",async()=>{
 const vm=require("node:vm"),fs=require("node:fs");
 const status={},button={},out={replaceChildren(...nodes){this.nodes=nodes;}};
 const form={dataset:{media:"image"},querySelector:q=>q.includes("status")?status:button,
  parentElement:{querySelector:()=>out},closest:()=>({hidden:false}),
  addEventListener(_type,fn){this.submit=fn;}};
 const requests=[];
 let enabled=false,route;
 vm.runInNewContext(fs.readFileSync(require.resolve("../nexus-studio.js"),"utf8"),{
  window:{Telegram:{WebApp:{initData:"signed-fixture"}},addEventListener(_,fn){route=fn;}},
  document:{querySelectorAll:s=>s==="form.nx-media-form[data-media]"?[form]:s===".nx-media-form"?[{},form]:[],getElementById:id=>id==="nx-photo-text"?null:({addEventListener(){}}),createElement:tag=>({tag,decode:async()=>{}})},
  location:{href:"https://fixture.invalid/?screen=image"},URL,Blob,atob,Uint8Array,
  FormData:class{get(k){return k==="prompt"?"Зимний лес":null;}},
  fetch:async(from,opts)=>{
   requests.push([from,opts.method]);
   return Response.json(opts.method==="POST"?{mimeType:"image/png",image:png}:{enabled});
  }
 });
 await new Promise(setImmediate);
 assert.equal(button.disabled,true);
 const event={preventDefault(){}};
 await form.submit(event);
 assert.deepEqual(requests,[["/api/monteir/free-image",undefined]]);
 enabled=true;route({detail:"image"});await new Promise(setImmediate);
 assert.equal(button.disabled,false);
 await form.submit(event);
 assert.equal(out.nodes[0].textContent,"Результат");
 assert.equal(out.nodes[1].tag,"img");
 assert.equal(out.nodes[2].download,"MONTEIR.png");
 assert.equal(status.textContent,"Изображение готово.");
 URL.revokeObjectURL(out.nodes[1].src);
});

test("Schnell uses four fixed steps; arbitrary model rejected; cap shared with klein",async t=>{
 let requests=0;
 const req=await host(t,{env:cfg,transport:async(url,opts)=>{
  requests++;
  assert.match(url, /\/ai\/run\/@cf\/black-forest-labs\/flux-1-schnell$/);
  assert.equal(opts.headers["Content-Type"],"application/json");
  assert.deepEqual(JSON.parse(opts.body),{prompt:"Зимний лес",steps:4});
  return Response.json({success:true,result:{image:png}});
 }});
 const body={initData:init(123),prompt:"Зимний лес",steps:99};
 assert.equal((await req({...body,model:"gpt-image-2"})).status,400);
 assert.equal(requests,0);
 assert.equal((await req({...body,model:"schnell"})).status,200);
 assert.equal((await req({...body,model:"klein"})).status,429);
 assert.equal(requests,1);
});

test("public FLUX: signed users, one attempt each and five total",async t=>{
 let requests=0;
 const req=await host(t,{env:{...cfg,MONTEIR_CF_IMAGE_OWNER:undefined,MONTEIR_CF_IMAGE_PUBLIC:"true"},transport:async(url,opts)=>{
  requests++;
  assert.match(url,/flux-1-schnell$/);
  assert.deepEqual(JSON.parse(opts.body),{prompt:"Зима",steps:4});
  return Response.json({success:true,result:{image:png}});
 }});
 assert.deepEqual(await(await req()).json(),{enabled:true,mode:"public",dailyCap:5});
 assert.equal((await req({prompt:"Зима",initData:"fake"})).status,401);
 const body={prompt:"Зима",initData:init(321)};
 assert.equal((await req({...body,model:"klein"})).status,400);
 assert.equal((await req(body)).status,200);
 assert.deepEqual(await(await req(body)).json(),{error:"user_daily_limit"});
 for(const id of [322,323,324,325])assert.equal((await req({...body,initData:init(id)})).status,200);
 assert.deepEqual(await(await req({...body,initData:init(326)})).json(),{error:"daily_capacity"});
 assert.equal(requests,5);
});
