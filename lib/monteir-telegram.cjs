"use strict";
const crypto=require("node:crypto");
const fs=require("node:fs/promises");
const path=require("node:path");
const {configureChannel,targetFor}=require("./monteir-channel.cjs");
const name="MONTEIR AI", username="monteir_ai_bot", route="/api/telegram/monteir-webhook";
const app="https://nikolay21werner-del-qsminiappgithub-8703.twc1.net/";
const webhookUrl=new URL(route,app).href;
const short="🎄 MONTEIR AI • Новогодняя студия. Выбирай идеи, добавляй своё фото и собирай коллажи прямо в Telegram.";
const description="🎄 Добро пожаловать в MONTEIR AI! Ты в главной роли. Открой студию, выбери сюжет в галерее или собери коллаж из своих фото прямо на телефоне. ИИ-генерация пока не подключена.";
const welcome="🎄 Привет! Ты в MONTEIR AI.\n\nЗдесь ты в главной роли. Загляни в праздничную галерею, выбери идею или собери коллаж из своих фото.\n\nНажми «Открыть студию», чтобы начать.";
const avatar=path.join(__dirname,"../assets/monteir-holiday/bot-avatar.jpg");
function create({token=process.env.MONTEIR_BOT_TOKEN,fetchImpl=globalThis.fetch,readAvatar=()=>fs.readFile(avatar),channel=process.env.MONTEIR_CHANNEL||"@MONTEIR_AI",log=console}={}){
 token=typeof token==="string"&&/^\d{5,20}:[A-Za-z0-9_-]{20,100}$/.test(token.trim())?token.trim():"";
 const secret=token&&crypto.createHmac("sha256",token).update("monteir-webhook-v1").digest("hex");
 const state={identity:false,profile:false,webhook:false};
 const sent=new Map(),pending=new Map();
 const configuredChannel=targetFor(channel);let identity=null;
 function failure(code){return Object.assign(new Error(code),{code});}
 async function call(method,body={}){
  const multipart=body instanceof FormData;
  try{
   const res=await fetchImpl("https://api.telegram.org/bot"+token+"/"+method,{method:"POST",headers:multipart?undefined:{"Content-Type":"application/json"},body:multipart?body:JSON.stringify(body),signal:AbortSignal.timeout(9000),redirect:"error"});
   const data=await res.json();if(!res.ok||!data?.ok)throw failure(method);
   return data.result;
  }catch{throw failure(method+"_failed");}
 }
 async function start(){
  if(!token)return;
  try{
   const me=await call("getMe");
   if(!me?.is_bot||String(me.username||"").toLowerCase()!==username)throw failure("wrong_bot");
   state.identity=true;
   identity=me.id;
   const syncText=async(getter,setter,key,value)=>{
    const current=await call(getter);
    if(current?.[key]!==value)await call(setter,{[key]:value});
   };
   const jobs=[
    syncText("getMyName","setMyName","name",name),
    syncText("getMyDescription","setMyDescription","description",description),
    syncText("getMyShortDescription","setMyShortDescription","short_description",short),
    call("setMyCommands",{commands:[{command:"start",description:"Открыть новогоднюю студию"},{command:"help",description:"Как пользоваться студией"}]}),
    call("setChatMenuButton",{menu_button:{type:"web_app",text:"Открыть студию",web_app:{url:app}}}),
    (async()=>{const image=await readAvatar(),body=new FormData();body.append("photo",JSON.stringify({type:"static",photo:"attach://avatar"}));body.append("avatar",new Blob([image],{type:"image/jpeg"}),"monteir-ai.jpg");return call("setMyProfilePhoto",body);})()
   ];
   const hook=(async()=>{
    const old=await call("getWebhookInfo");
    if(old?.url&&old.url!==webhookUrl)throw failure("existing_webhook_not_changed");
    await call("setWebhook",{url:webhookUrl,secret_token:secret,allowed_updates:["message"]});
    if((await call("getWebhookInfo"))?.url!==webhookUrl)throw failure("webhook_not_verified");
    state.webhook=true;
   })();
   const result=await Promise.allSettled([...jobs,hook]);
   state.profile=result.slice(0,jobs.length).every(x=>x.status==="fulfilled");
   for(const x of result)if(x.status==="rejected")log.warn("MONTEIR Telegram setup: "+(x.reason?.code||"asset_unavailable"));
   if(state.profile&&state.webhook)log.info("MONTEIR Telegram profile and webhook ready");
   else if(state.webhook)log.info("MONTEIR Telegram webhook ready; profile setup incomplete");
  }catch(e){log.warn("MONTEIR Telegram setup: "+(e.code||"setup_failed"));}
 }
 function authorized(header){
  if(!secret||!state.identity||typeof header!=="string"||header.length!==secret.length)return false;
  const got=Buffer.from(header),want=Buffer.from(secret);
  return got.length===want.length&&crypto.timingSafeEqual(got,want);
 }
 async function update(data){
  const m=data?.message,text=m?.text,id=data?.update_id;
  if(!Number.isSafeInteger(id)||m?.chat?.type!=="private"||!Number.isSafeInteger(m.chat.id)||typeof text!=="string")return;
  const command=/^\/(start|help|channelsetup)(?:@([A-Za-z\d_]+))?(?:\s|$)/i.exec(text);
  if(!command||(command[2]&&command[2].toLowerCase()!==username))return;
  const now=Date.now();for(const [k,v] of sent)if(v+1800000<now)sent.delete(k);
  if(sent.has(id))return;
  if(pending.has(id))return pending.get(id);
  const isChannel=command[1].toLowerCase()==="channelsetup";
  if(isChannel && (!configuredChannel || m.from?.id!==m.chat.id || /^\/channelsetup(?:@[\w]+)?\s*$/i.test(text)===false))return;
  const job=(isChannel
    ?configureChannel({target:configuredChannel,member:m.from.id,identity,call,readAvatar})
      .catch(()=> "Не удалось применить всё оформление. Проверь право бота менять профиль канала.")
      .then(reply=>call("sendMessage",{chat_id:m.chat.id,text:reply}))
    :call("sendMessage",{chat_id:m.chat.id,text:welcome,reply_markup:{inline_keyboard:[[{text:"Открыть студию",web_app:{url:app}}]]}}))
    .then(()=>{sent.set(id,now);while(sent.size>2048)sent.delete(sent.keys().next().value);})
    .finally(()=>pending.delete(id));
  pending.set(id,job);
  return job;
 }
 return {start,authorized,update,status:()=>({...state})};
}
module.exports={route,create,name,short,description,welcome,app};
