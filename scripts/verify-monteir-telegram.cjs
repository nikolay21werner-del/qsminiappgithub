"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {create,app,route,short,description,welcome}=require("../lib/monteir-telegram.cjs");
const pub=new URL(route,app).href;
const token="123456789:mockonlyABCDEFGHIJKLMNOPQRSTUVWXYZ";
function stub(username,initial=""){
 let registered=initial;
 const calls=[], logger={info(){},warn(){}};
 const bot=create({token,readAvatar:async()=>Buffer.from([255,216,255,217]),log:logger,fetchImpl:async(url,request)=>{
  assert.equal(new URL(url).hostname,"api.telegram.org");
  const method=url.split("/").pop(), content=request.body instanceof FormData?request.body:JSON.parse(request.body);
  calls.push([method,content]);
  let result=true;
  if(method==="getMe")result={is_bot:true,username};
  if(method==="getWebhookInfo")result={url:registered};
  if(method==="setWebhook")registered=content.url;
  if(method==="setMyProfilePhoto"){assert.equal(JSON.parse(content.get("photo")).photo,"attach://avatar");assert.equal(content.get("avatar").type,"image/jpeg");}
  return new Response(JSON.stringify({ok:true,result}),{status:200});
 }});
 return {bot,calls};
}
test("wrong bot cannot be changed and cannot accept a webhook",async()=>{
 const {bot,calls}=stub("QUANTSIGNAL_AI_BOT");await bot.start();
 assert.deepEqual(calls.map(x=>x[0]),["getMe"]);assert.equal(bot.authorized("0".repeat(64)),false);
});
test("no token makes no Telegram request",async()=>{
 const bot=create({token:"",fetchImpl:()=>assert.fail("unexpected request")});
 await bot.start();assert.deepEqual(bot.status(),{identity:false,profile:false,webhook:false});
});
test("adds description and avatar, configures only new bot and verifies its webhook",async()=>{
 assert(short.length<=120&&description.length<=512);
 const {bot,calls}=stub("MONTEIR_AI_BOT");await bot.start();
 assert.deepEqual(bot.status(),{identity:true,profile:true,webhook:true});
 assert(calls.some(([method])=>method==="setMyProfilePhoto"));
 assert.equal(calls.find(([m])=>m==="setMyDescription")[1].description,description);
 const config=calls.find(([method])=>method==="setWebhook")[1];
 assert.equal(config.url,pub);assert.equal(bot.authorized(config.secret_token),true);
 assert.equal(bot.authorized(config.secret_token.replace(/^./,"z")),false);
 const data={update_id:1,message:{text:"/start",chat:{type:"private",id:1234}}};
 await Promise.all([bot.update(data),bot.update(data)]);await bot.update(data);
 await bot.update({update_id:2,message:{text:"/start@QUANTSIGNAL_AI_BOT",chat:{type:"private",id:1234}}});
 await bot.update({update_id:3,message:{text:"/start",chat:{type:"group",id:1234}}});
 const sends=calls.filter(([method])=>method==="sendMessage");assert.equal(sends.length,1);
 assert.equal(sends[0][1].text,welcome);assert.equal(sends[0][1].reply_markup.inline_keyboard[0][0].web_app.url,app);
});
test("preserves an existing unrelated webhook",async()=>{
 const {bot,calls}=stub("monteir_ai_bot","https://example.test/other");await bot.start();
 assert.equal(bot.status().webhook,false);assert.equal(calls.some(([m])=>m==="setWebhook"),false);
});
