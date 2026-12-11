(()=>{
"use strict";
const q=id=>document.getElementById(id), root=q("view-reels");
if(!root)return;
const tg=window.Telegram?.WebApp;
const stages=["portrait","video","music","mix"];
const forms=Object.fromEntries(stages.map(step=>[step,q("nr-"+step)]));
const jobs=new Map(), pending=new Map(), results=new Map();
let mode="simple", screen="portrait", capability=null, capabilityBusy=false, photo="", videoPhoto="", audio="", photoSeq=0,videoSeq=0,audioSeq=0;
let preset={title:"Портрет как с iPhone",subject:"person",prompt:"",motion:"push"};
const stop=ms=>new Promise(r=>setTimeout(r,ms));
const text=(el,value)=>{el.textContent=value;};
const status=(step,msg)=>text(forms[step].querySelector(".nr-status"),msg);
const show=(id)=>{
 screen=id;
 root.querySelectorAll("[data-nr-panel]").forEach(v=>v.hidden=v.dataset.nrPanel!==id);
 root.querySelectorAll("[data-nr-go]").forEach(b=>b.dataset.nrGo===id?b.setAttribute("aria-current","step"):b.removeAttribute("aria-current"));
 if(!root.hidden)window.scrollTo(0,0);
};
const known={
  reels_not_enabled:"Генерация пока не подключена.",
  estimate_unavailable:"Провайдер не дал полную оценку стоимости. Ничего не запущено.",
  over_budget:"Оценка выше установленного лимита. Ничего не запущено.",
  invalid_photo:"Не удалось прочитать фото. Попробуй другое изображение.",
  portrait_required:"Нужен готовый портрет из этой сессии.",
  audio_and_video_required:"Нужны готовый клип и трек из этой сессии или свой MP3/M4A.",
  quote_expired:"Цена устарела. Запроси новую оценку.",
  quote_used:"Это подтверждение уже было использовано.",
  job_missing:"Задание или ссылка истекли.",
  rate_limited:"Слишком много запросов. Подожди минуту.",
  reels_access_denied:"Генерация пока доступна только участникам теста.",
  telegram_required:"Открой Mini App заново через Telegram.",
  provider_submit_failed:"Провайдер не подтвердил запуск. Не повторяй запрос сразу.",
  provider_failed:"Задание не завершилось на стороне провайдера.",
  provider_unavailable:"Не удалось связаться с провайдером."
};
function allowed(){
  return capability===true&&Boolean(tg?.initData);
}
function available(step){
  if(step==="portrait")return Boolean(photo);
  if(step==="video")return Boolean(videoPhoto)||results.has("portrait");
  if(step==="mix")return results.has("video")&&(Boolean(audio)||results.has("music"));
  return true;
}
function buttons(){
 for(const step of stages){
  const form=forms[step], p=pending.get(step), busy=jobs.has(step);
  const a=form.querySelector("[data-nr-quote]"), b=form.querySelector("[data-nr-confirm]");
  a.disabled=!allowed()||!available(step)||busy||Boolean(p?.checking);
  b.hidden=!p?.quote||busy;
 }
 text(q("nr-video-gate"),videoPhoto?"Выбранное фото готово для видео.":results.has("portrait")?"Будет использован готовый портрет.":"Выбери фото или создай портрет.");
 text(q("nr-mix-gate"),available("mix")?"Всё готово к сборке.":results.has("video")?"Добавь свой трек или создай его выше.":"Сначала создай видео, затем добавь трек.");
}
function invalidate(step,clear=true){
 const p=pending.get(step);
 pending.delete(step);
 if(clear&&p&&!jobs.has(step))status(step,"");
 buttons();
}
function invalidateDownstream(step){
 const deps=step==="portrait"?["video","mix"]:step==="music"||step==="video"?["mix"]:[];
 for(const dep of deps){
   pending.delete(dep);
   if(!jobs.has(dep)&&results.has(dep)){
     results.delete(dep);forms[dep].querySelector(".nr-result").replaceChildren();
     status(dep,"");
   }
 }
}
async function capabilityCheck(){
 if(capabilityBusy)return;
 capabilityBusy=true;
 try{
  const r=await fetch("/api/ai/reels",{headers:{Accept:"application/json"},cache:"no-store"});
  if(!r.ok)throw Error();
  capability=Boolean((await r.json()).enabled);
  text(q("nr-capability"),!capability?"Генерация не подключена":tg?.initData?"Готово к работе":"Генерация в Telegram");
 }catch{
  capability=false;text(q("nr-capability"),"Сервис недоступен");
 }finally{capabilityBusy=false;buttons();}
}
function request(body){
 return fetch("/api/ai/reels",{method:"POST",
  headers:{Accept:"application/json","Content-Type":"application/json"},
  body:JSON.stringify({...body,initData:tg?.initData||""}),cache:"no-store",credentials:"same-origin"
 }).then(async r=>{
   const d=await r.json().catch(()=>({}));
   if(!r.ok){const e=Error(known[d.error]||"Не удалось выполнить запрос.");e.code=d.error;e.status=r.status;throw e;}
   return d;
 });
}
function localData(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(String(reader.result||""));
  reader.onerror=()=>reject(Error("Не удалось открыть файл."));reader.readAsDataURL(blob);
 });
}
async function makeJPEG(file,crop=false){
 if(!file||file.size>20_000_000||!/^image\/(?:jpeg|png|webp)$/.test(file.type))
   throw Error("Выбери JPEG, PNG или WebP до 20 МБ.");
 const url=URL.createObjectURL(file), image=new Image();
 try{
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error("Не удалось открыть фото."));image.src=url;});
  if(!image.naturalWidth||!image.naturalHeight)throw Error("Фото пустое.");
  const scale=Math.min(1,1440/Math.max(image.naturalWidth,image.naturalHeight)), canvas=document.createElement("canvas");
  canvas.width=crop?720:Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=crop?1280:Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("Изображения в этом браузере недоступны.");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  if(crop){const w=image.naturalWidth,h=image.naturalHeight,cw=Math.min(w,h*9/16),ch=cw*16/9;
   ctx.drawImage(image,(w-cw)/2,(h-ch)/2,cw,ch,0,0,720,1280);
  }else ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const jpeg=canvas.toDataURL("image/jpeg",.84);
  if(jpeg.length>2_500_000)throw Error("Слишком большой файл после сжатия. Выбери другое фото.");
  return jpeg;
 }finally{URL.revokeObjectURL(url);}
}
q("nr-photo").addEventListener("change",async e=>{
 const seq=++photoSeq, file=e.target.files?.[0];photo="";invalidate("portrait");
 const preview=q("nr-source");preview.hidden=true;preview.removeAttribute("src");
 if(!file){text(q("nr-photo-name"),"");return;}
 text(q("nr-photo-name"),"Готовим фото на устройстве…");
 try{
  const data=await makeJPEG(file);
  if(seq!==photoSeq)return;
  photo=data;preview.src=photo;preview.hidden=false;text(q("nr-photo-name"),"Фото готово. Отправки пока не было.");
 }catch(err){if(seq===photoSeq)text(q("nr-photo-name"),err.message);}
 buttons();
});
q("nr-video-photo").addEventListener("change",async e=>{
 const seq=++videoSeq, file=e.target.files?.[0];videoPhoto="";invalidate("video");
 if(!file){text(q("nr-video-photo-name"),"");return;}
 text(q("nr-video-photo-name"),"Подгоняем фото под 9:16 на устройстве…");
 try{
  const data=await makeJPEG(file,true);if(seq!==videoSeq)return;
  videoPhoto=data;text(q("nr-video-photo-name"),"Фото готово. Отправки пока не было.");
 }catch(err){if(seq===videoSeq)text(q("nr-video-photo-name"),err.message);}
 buttons();
});
q("nr-own-audio").addEventListener("change",async e=>{
 const seq=++audioSeq,file=e.target.files?.[0];audio="";invalidate("mix");
 if(!file){text(q("nr-audio-name"),"");return;}
 try{
  const name=String(file.name||""), type=/\.m4a$/i.test(name)?"audio/mp4":/\.mp3$/i.test(name)?"audio/mpeg":file.type;
  if(file.size>1_900_000||!["audio/mpeg","audio/mp4"].includes(type))throw Error("Нужен MP3 или M4A до 1,9 МБ.");
  const data=await localData(file.slice(0,file.size,type));
  if(seq!==audioSeq)return;
  audio=data;text(q("nr-audio-name"),"Свой трек выбран и будет использован при сборке.");
 }catch(err){if(seq===audioSeq)text(q("nr-audio-name"),err.message);}
 buttons();
});
function payload(step){
 const pro=mode==="pro";
 if(step==="portrait")return {step,model:pro?q("nr-image-model").value:"nano",image:photo,subject:preset.subject,prompt:(pro?q("nr-image-prompt").value:"")||preset.prompt};
 if(step==="video")return {step,seconds:pro?Number(q("nr-seconds").value):5,motion:pro?q("nr-motion").value:preset.motion,subject:preset.subject,prompt:(pro?q("nr-video-prompt").value:"")||preset.prompt,...(videoPhoto?{image:videoPhoto}:{portrait:results.get("portrait")?.asset})};
 if(step==="music")return {step,prompt:(pro?q("nr-music-prompt").value:"")||(preset.kind==="music"?preset.prompt:"")};
 return {step,video:results.get("video")?.asset,...(audio?{audio}:{audioToken:results.get("music")?.asset})};
}
function linkFor(raw){
 try{const u=new URL(String(raw));return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&!u.hash&&/^(?:[a-z0-9-]+\.)?fal\.media$/i.test(u.hostname)&&u.pathname.startsWith("/files/")?u.href:null;}
 catch{return null;}
}
function render(step,data){
 const url=linkFor(data.url);
 if(!url||typeof data.asset!=="string")throw Error("Файл не получен.");
 const target=forms[step].querySelector(".nr-result");
 const element=document.createElement(step==="portrait"?"img":step==="music"?"audio":"video");
 element.src=url;
 if(step==="portrait")element.alt="Готовый портрет";
 else{element.controls=true;element.preload="metadata";if(step!=="music")element.playsInline=true;}
 const link=document.createElement("a");link.href=url;link.target="_blank";link.rel="noopener noreferrer";link.textContent=step==="mix"?"Открыть MP4 и сохранить ↗":"Открыть файл ↗";
 target.replaceChildren(element,link);
 if(step==="portrait"||step==="video"){
  const next=document.createElement("button");next.type="button";next.className="nx-shortcut nr-next";
  next.textContent=step==="portrait"?"Дальше: видео →":"Дальше: музыка →";
  next.addEventListener("click",()=>show(step==="portrait"?"video":"audio"));target.append(next);
 }
 results.set(step,{asset:data.asset,url});
 window.dispatchEvent(new CustomEvent("nexus:creation",{detail:{kind:step,url}}));
 invalidateDownstream(step);
}
function addPollButton(step,job){
 const b=document.createElement("button");
 b.type="button";b.className="nx-shortcut nr-next";b.textContent="Проверить готовность";
 b.addEventListener("click",()=>{b.remove();void poll(step,job,5);});
 const result=forms[step].querySelector(".nr-result");
 result.querySelector(".nr-next")?.remove();result.append(b);
}
async function poll(step,job,limit){
 for(let i=0;i<limit;i++){
  if(i)await stop(5000);
  if(jobs.get(step)!==job)return;
  try{
   const d=await request({action:"check",job});
   if(d.status==="complete"){
    render(step,d);jobs.delete(step);status(step,step==="mix"?"MP4 готов. Сохрани файл.":"Готово.");buttons();return;
   }
   status(step,d.status==="running"?"Создаём файл…":"Задание в очереди…");
  }catch(e){
   status(step,e.message);
   if(e.status===410||e.code==="provider_failed"||e.code==="result_missing"){jobs.delete(step);buttons();}
   else addPollButton(step,job);
   return;
  }
 }
 status(step,"Задание ещё выполняется. Можно проверить готовность позже.");addPollButton(step,job);
}
for(const step of stages){
 const form=forms[step], b=form.querySelector("[data-nr-confirm]");
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!allowed()||!available(step)||jobs.has(step))return;
  const draft={checking:true};pending.set(step,draft);buttons();status(step,"Проверяем стоимость…");
  try{
   const value=payload(step);
   // No personal photo, audio, or prompt is sent for a price check.
   const d=await request({action:"quote",step,model:value.model,seconds:value.seconds});
   if(pending.get(step)!==draft)return;
   if(!Number.isFinite(d.estimateUsd)||typeof d.quote!=="string")throw Error("Оценка стоимости недоступна.");
   const human=new Intl.NumberFormat("ru-RU",{style:"currency",currency:"USD",maximumFractionDigits:4}).format(d.estimateUsd);
   pending.set(step,{quote:d.quote,value});
   text(b,"Запустить · ≈ "+human);
   status(step,"Оценка: "+human+". Запрос отправится только после подтверждения.");
  }catch(e){if(pending.get(step)===draft){pending.delete(step);status(step,e.message);}}
  buttons();
 });
 b.addEventListener("click",async()=>{
  const ready=pending.get(step);
  if(!ready?.quote||jobs.has(step))return;
  pending.delete(step);jobs.set(step,"submitting");buttons();status(step,"Отправляем задание…");
  try{
   const d=await request({action:"submit",quote:ready.quote,...ready.value});
   if(typeof d.job!=="string"||!d.job)throw Error("Не получили номер задания. Не повторяй запуск сразу.");
   jobs.set(step,d.job);forms[step].querySelector(".nr-result").replaceChildren();void poll(step,d.job,16);
  }catch(e){jobs.delete(step);status(step,e.message==="Failed to fetch"?"Связь прервалась. Не повторяй запуск сразу.":e.message);buttons();}
 });
 form.querySelectorAll("textarea,select").forEach(i=>i.addEventListener("input",()=>invalidate(step)));
}
root.querySelectorAll("[data-nr-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.nrGo)));
root.querySelectorAll("[data-nr-mode]").forEach(b=>b.addEventListener("click",()=>{
 if(mode===b.dataset.nrMode)return;
 mode=b.dataset.nrMode;
 root.querySelectorAll("[data-nr-mode]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.nrMode===mode)));
 root.querySelectorAll(".nr-pro").forEach(v=>v.hidden=mode!=="pro");
 stages.forEach(x=>invalidate(x));
}));
window.addEventListener("nexus:route",e=>{if(e.detail==="reels")void capabilityCheck();});
const holidayStyles=Object.freeze({
 gold:"Vertical Christmas film, warm golden fairy lights and ruby ornaments, gentle camera push, natural motion, preserve the subject's likeness and clothing.",
 night:"Vertical New Year's Eve film with soft snowfall and warm golden fireworks in the distance, subtle motion and a measured camera push, preserve the subject's likeness and clothing."
});
const styleButtons=[...root.querySelectorAll("[data-mo-style]")];
for(const b of styleButtons)b.addEventListener("click",()=>{
 const picked=b.dataset.moStyle;
 if(!Object.hasOwn(holidayStyles,picked))return;
 for(const other of styleButtons)other.setAttribute("aria-pressed",String(other===b));
 q("nr-video-prompt").value=holidayStyles[picked];
 // A selected style updates the real generation payload, including in simple mode.
 preset={...preset,kind:"video",prompt:holidayStyles[picked],motion:"push"};
 q("nr-motion").value="push";invalidate("video");buttons();
});
window.addEventListener("nexus:reels-preset",e=>{
 for(const b of styleButtons)b.setAttribute("aria-pressed","false");
 const d=e.detail||{};
 const kind=["photo","video","music"].includes(d.kind)?d.kind:"photo";
 preset={kind,title:String(d.title||"Портрет как с iPhone").slice(0,80),subject:["person","vehicle","product"].includes(d.subject)?d.subject:"person",prompt:String(d.prompt||"").slice(0,450),motion:["push","still","pan"].includes(d.motion)?d.motion:"push"};
 text(q("nr-preset-title"),preset.title.toUpperCase());
 q("nr-image-prompt").value=kind==="photo"?preset.prompt:"";
 q("nr-video-prompt").value=kind==="video"?preset.prompt:"";
 q("nr-music-prompt").value=kind==="music"?preset.prompt:"";
 q("nr-motion").value=preset.motion;
 stages.forEach(x=>invalidate(x));
 show(kind==="video"?"video":kind==="music"?"audio":"portrait");
});
show(screen);buttons();if(!root.hidden)void capabilityCheck();
})();