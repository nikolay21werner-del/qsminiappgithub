"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createHmac}=require("node:crypto");
const reels=require("../api/ai/reels");
const token="fixture-reels-token";
function init(id){
 const values={auth_date:String(Math.floor(Date.now()/1000)),signature:"local-fixture-signature",user:JSON.stringify({id})};
 const msg=Object.keys(values).sort().map(k=>k+"="+values[k]).join("\n");
 const key=createHmac("sha256","WebAppData").update(token).digest();
 return new URLSearchParams({...values,hash:createHmac("sha256",key).update(msg).digest("hex")}).toString();
}
function call(body,method="POST"){
 return new Promise((resolve,reject)=>{
  const res={statusCode:200,setHeader(){},end(s){resolve({status:this.statusCode,data:JSON.parse(s)});}};
  Promise.resolve(reels({method,body,headers:{"content-type":"application/json"}},res)).catch(reject);
 });
}
test("a confirmed and priced portrait → video → track → MP4, with no paid requests",async()=>{
 const saved={...process.env}, original=global.fetch;
 try{
  Object.assign(process.env,{BOT_TOKEN:token,TELEGRAM_BOT_TOKEN:"",FAL_KEY:"fixture",
   NEXUS_MEDIA_ENABLED:"true",NEXUS_MEDIA_TELEGRAM_IDS:"1,2",NEXUS_REELS_ENABLED:"false",
   NEXUS_REELS_MAX_ESTIMATE_USD:"5"});
  assert.equal((await call(null,"GET")).data.enabled,false);
  assert.equal((await call({action:"quote"})).status,503);
  process.env.NEXUS_REELS_ENABLED="true";
  assert.equal((await call(null,"GET")).data.enabled,true);
  let paid=0, quoted=0;
  let lastInput;
  const jobs=new Map(), types=[
   ["nano-banana-3","portrait",".jpeg","image/jpeg"],
   ["seedance-2.5","video",".mp4","video/mp4"],
   ["minimax-music","music",".mp3","audio/mpeg"],
   ["ffmpeg-api","mix",".mp4","video/mp4"]
  ];
  global.fetch=async (u,o)=>{
   const url=new URL(u), name=url.pathname;
   if(url.hostname==="api.fal.ai"){
    quoted++;const price=JSON.parse(o.body);
    assert.ok(!o.body.includes("data:")&&!o.body.includes("don't send this"));
    assert.equal(price.items.length,1);
    return {ok:true,status:200,json:async()=>({items:[{status:"complete",cost_subtotal:"0.20"}]})};
   }
   assert.equal(url.hostname,"queue.fal.run");
   if(o.method==="POST"){
    paid++;lastInput=JSON.parse(o.body);
    const kind=types.find(x=>name.includes(x[0]));assert.ok(kind);
    const rid="00000000-0000-4000-8000-"+String(paid).padStart(12,"0");
    jobs.set(rid,kind);
    return {ok:true,status:200,json:async()=>({request_id:rid})};
   }
   const rid=name.split("/")[4], t=jobs.get(rid);assert.ok(t);
   if(name.endsWith("/status"))return {ok:true,status:200,json:async()=>({status:"COMPLETED"})};
   const file={url:"https://v3b.fal.media/files/demo/"+t[1]+t[2],content_type:t[3]};
   return {ok:true,status:200,json:async()=>t[1]==="portrait"?{images:[file]}:t[1]==="music"?{audio:file}:{video:file}};
  };
  const clean=init(1);
  assert.equal((await call({action:"quote",step:"portrait",initData:init(3)})).status,403);
  const originalPhoto="data:image/jpeg;base64,"+Buffer.from([255,216,255,...Array(17).fill(1)]).toString("base64");
  async function submit(step,values={}){
   const q=await call({action:"quote",step,...values,initData:clean});
   assert.equal(q.status,200);assert.equal(q.data.estimateUsd,.20);
   const p={action:"submit",step,...values,initData:clean,quote:q.data.quote};
   const d=await call(p);
   assert.equal(d.status,202,JSON.stringify(d.data));
   const other=await call({action:"check",job:d.data.job,initData:init(2)});
   assert.equal(other.status,410);
   const output=await call({action:"check",job:d.data.job,initData:clean});
   assert.equal(output.status,200);assert.equal(output.data.status,"complete");
   return {output:output.data,p};
  }
  assert.equal((await call({action:"submit",step:"portrait",image:originalPhoto,initData:clean})).status,409);
  assert.equal(paid,0);
  const p=await submit("portrait",{model:"nano",image:originalPhoto,prompt:"don't send this during a quote"});
  assert.equal(lastInput.aspect_ratio,"9:16");
  assert.equal(lastInput.image_urls[0],originalPhoto);
  assert.equal((await call(p.p)).status,409);
  const v=await submit("video",{seconds:5,motion:"pan",portrait:p.output.asset});
  assert.equal(lastInput.duration,"5");
  assert.equal(lastInput.generate_audio,false);
  assert.equal(lastInput.image_url,p.output.url);
  const m=await submit("music");
  assert.equal(lastInput.is_instrumental,true);
  const final=await submit("mix",{video:v.output.asset,audioToken:m.output.asset});
  assert.equal(lastInput.video_url,v.output.url);
  assert.equal(lastInput.audio_url,m.output.url);
  assert.equal(lastInput.video_fill,"none");
  assert.equal(final.output.mimeType,"video/mp4");
  const direct=await submit("video",{seconds:5,motion:"pan",image:originalPhoto,subject:"vehicle"});
  assert.equal(direct.output.mimeType,"video/mp4");
  assert.equal(lastInput.image_url,originalPhoto);
  assert.equal(paid,5);assert.equal(quoted,5);
 }finally{process.env=saved;global.fetch=original;}
});
