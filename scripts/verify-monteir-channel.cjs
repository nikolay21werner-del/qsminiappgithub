"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {configureChannel,targetFor,title,description}=require("../lib/monteir-channel.cjs");
function setup(owner="creator",can_change_info=true){
 let data={id:-1000000001,type:"channel",username:"monteir_example",title:"Old title",description:"Old desc"};
 let updates=0;
 const calls=[];
 const run=()=>configureChannel({target:targetFor("@MONTEIR_EXAMPLE"),identity:1,member:2,readAvatar:async()=>Buffer.from([255,216,255,217]),call:async (m,d)=>{
  calls.push(m);
  if(m==="getChat")return {...data};
  if(m==="getChatMember")return d.user_id===2?{status:owner}:{status:"administrator",can_change_info};
  if(m==="setChatTitle")data.title=d.title;
  if(m==="setChatDescription")data.description=d.description;
  if(m==="setChatPhoto"){assert.equal(d.get("chat_id"),String(data.id));assert.equal(d.get("photo").type,"image/jpeg");data.photo={small_file_id:"p"};}
  updates++;
 }});
 return {run,calls,data,updates:()=>updates};
}
test("verifies title, description, studio link and uploaded avatar",async()=>{
 const stub=setup(); assert.match(await stub.run(),/обновлены/);assert.equal(stub.updates(),3);assert.equal(stub.data.title,title);assert.equal(stub.data.description,description);assert(description.length<=255);
});
test("rejects non-creator and channel admin without edit rights",async()=>{
 for(const a of [setup("administrator"),setup("creator",false)]){await a.run();assert.equal(a.updates(),0);}
 assert.equal(targetFor("https://t.me/monteir_example"),"");
});
