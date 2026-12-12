"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const bot=require("../lib/monteir-telegram.cjs");
function fixture(current,{rejectSet=false}={}) {
 const methods=[], logging=[];let hook="";
 const service=bot.create({token:"1234567:"+("a".repeat(36)),readAvatar:async()=>Buffer.from("mock"),log:{info:s=>logging.push(s),warn:s=>logging.push(s)},fetchImpl:async(url,init)=>{
  const method=url.split("/").pop();methods.push(method);
  let result=true;
  if(method==="getMe")result={id:123,is_bot:true,username:"MONTEIR_AI_BOT"};
  if(method==="getMyName")result={name:current};
  if(method==="getMyDescription")result={description:bot.description};
  if(method==="getMyShortDescription")result={short_description:bot.short};
  if(method==="getWebhookInfo")result={url:hook};
  if(method==="setWebhook")hook=JSON.parse(init.body).url;
  if(method==="setMyName"&&rejectSet)return Response.json({ok:false},{status:429});
  return Response.json({ok:true,result});
 }});
 return {service,methods,logging};
}
test("setup does not rewrite matching profile text",async()=>{
 const x=fixture(bot.name);await x.service.start();
 assert.equal(x.methods.some(m=>["setMyName","setMyDescription","setMyShortDescription"].includes(m)),false);
 assert.deepEqual(x.service.status(),{identity:true,profile:true,webhook:true});
});
test("rejecting a profile update does not mask a working webhook",async()=>{
 const x=fixture("old",{rejectSet:true});await x.service.start();
 assert.ok(x.methods.includes("setMyName"));
 assert.deepEqual(x.service.status(),{identity:true,profile:false,webhook:true});
 assert.ok(x.logging.includes("MONTEIR Telegram webhook ready; profile setup incomplete"));
});
