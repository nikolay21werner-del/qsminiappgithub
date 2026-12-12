(()=>{
"use strict";
const tg=window.Telegram?.WebApp;
const forms=[...document.querySelectorAll("form.nx-media-form[data-media]")];
const shared={cap:null, capAt:0, request:null};
const sessions=new Map();
const freePilot=new WeakSet(), freeUrls=new WeakMap(), freeMode=new WeakMap();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function getCapabilities(){
 if(shared.cap && Date.now()-shared.capAt<30000)return shared.cap;
 if(shared.request)return shared.request;
 shared.request=fetch("/api/ai/media",{headers:{Accept:"application/json"},cache:"no-store"})
  .then(async r=>{if(!r.ok)throw Error("unavailable");shared.cap=await r.json();shared.capAt=Date.now();return shared.cap;})
  .finally(()=>{shared.request=null;});
 return shared.request;
}
function state(form,msg){form.querySelector(".nx-media-status").textContent=msg;}
function allow(form,yes){form.querySelector('button[type="submit"]').disabled=!yes;}
function api(body){return fetch("/api/ai/media",{
 method:"POST",headers:{Accept:"application/json","Content-Type":"application/json"},
 body:JSON.stringify({...body,initData:tg?.initData||""}),cache:"no-store",credentials:"same-origin"
}).then(async r=>{
 const value=await r.json().catch(()=>({}));
 if(!r.ok)throw Error(r.status===401?"Откройте приложение заново через Telegram.":r.status===403?"Генерация пока доступна только участникам теста.":r.status===429?"Лимит запросов. Попробуйте позже.":r.status===503?"Генератор пока не подключён.":r.status===400?"Проверьте описание и попробуйте ещё раз.":"Не удалось выполнить запрос к генератору.");
 return value;
});}
function mediaURL(raw){
 try{const u=new URL(String(raw));return u.protocol==="https:"&&(!u.port||u.port==="443")&&!u.username&&!u.password&&(u.hostname==="fal.media"||u.hostname.endsWith(".fal.media"))&&u.pathname.startsWith("/files/")?u.href:null;}catch(_){return null;}
}
function result(form,data){
 const url=mediaURL(data.url), kind=form.dataset.media;
 if(data.kind!==kind||!url)throw Error("Генератор не вернул подходящий файл.");
 const host=form.parentElement.querySelector(".nx-media-result");
 const element=document.createElement(kind==="image"?"img":"audio");
 element.src=url;
 if(kind==="image"){element.alt="Сгенерированное изображение";element.decoding="async";element.loading="lazy";}
 else{element.controls=true;element.preload="metadata";element.setAttribute("aria-label","Прослушать сгенерированный трек");}
 const link=document.createElement("a");link.href=url;link.target="_blank";link.rel="noopener noreferrer";link.textContent=kind==="image"?"Открыть изображение ↗":"Открыть аудиофайл ↗";
 host.replaceChildren(element,link);
 window.dispatchEvent(new CustomEvent("nexus:creation",{detail:{kind,url}}));
}
const photoForm=document.getElementById("nx-photo-text");
const photoOwner=form=>form===photoForm&&document.body.classList.contains("monteir-aurora");
const labels={schnell:["FLUX.1 Schnell","Быстрая","Авто"],klein:["FLUX.2 klein","1024","1:1 · 1024"]};
function paintPicker(form,flag){
 if(!photoOwner(form))return;
 form.querySelector(".au-photo-controls").hidden=false;
 form.querySelector("[data-au-prompt-step]").textContent="02";
 form.querySelector("[data-au-idea-step]").textContent="03";
 const old=form.querySelector("[data-free-image-model]");old.hidden=true;old.querySelector("select").disabled=true;
 const klein=form.querySelector("#au-klein-option"), controls=form.querySelectorAll("#au-image-picker input");
 klein.hidden=flag?.mode==="public";
 for(const input of controls)input.disabled=input.value==="klein"&&klein.hidden;
 if(klein.hidden)controls[0].checked=true;
 const model=(form.querySelector("#au-image-picker input:checked")?.value||"schnell");
 const [name,badge,format]=labels[model];
 form.querySelector("#au-model-name").textContent=name;
 form.querySelector("#au-model-badge").textContent=badge;
 form.querySelector("#au-model-format").textContent=format;
 form.querySelector("#au-model-price").textContent=flag?.enabled===true?"Бесплатная квота":"Не подключён";
}
let lastPhotoFlag;
if(photoForm){
 const picker=photoForm.querySelector("#au-image-picker"), prompt=photoForm.querySelector("[name=prompt]"), count=photoForm.querySelector("#au-prompt-count");
 const update=()=>count.textContent=Array.from(prompt.value).length+" / 600";
 picker.addEventListener("change",()=>{paintPicker(photoForm,lastPhotoFlag);picker.open=false;picker.querySelector("summary").focus();});
 prompt.addEventListener("input",update);
 photoForm.querySelectorAll("[data-polar-prompt]").forEach(b=>b.addEventListener("click",()=>queueMicrotask(update)));
 window.addEventListener("monteir:aurora-ready",()=>{
  count.hidden=false;update();paintPicker(photoForm,lastPhotoFlag);
  if(!photoForm.closest("[data-view]").hidden)void configure(photoForm);
 });
}
async function configure(form){
 try{
  if(form.dataset.media==="image"){
   const flag=await fetch("/api/monteir/free-image",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null);
   if(sessions.has(form))return;
   const picker=form.querySelector("[data-free-image-model]");
   if(picker)picker.hidden=photoOwner(form)||flag?.enabled!==true||flag?.mode==="public";
   lastPhotoFlag=flag;paintPicker(form,flag);
   if(flag?.enabled===true){
    freePilot.add(form);
    freeMode.set(form,flag.mode);
    const label=flag.mode==="public"?`Бесплатно: одна попытка на человека, всего до ${flag.dailyCap} в день. В Cloudflare уходит только описание.`:"Бесплатный тест Cloudflare только для владельца. Отправляется только описание.";
    state(form,tg?.initData?label:"Открой MONTEIR AI через Telegram.");
    allow(form,Boolean(tg?.initData));return;
   }
   freePilot.delete(form);
   freeMode.delete(form);
   state(form,"Бесплатная фотогенерация ещё не подключена.");
   allow(form,false);return;
  }
  const c=await getCapabilities();
  if(sessions.has(form))return;
  const ok=Boolean(c.enabled&&c.kinds?.[form.dataset.media]);
  state(form,ok?(tg?.initData?"Готово к генерации. Описание передаётся провайдеру после нажатия кнопки.":"Откройте Mini App через @QUANTSIGNAL_AI_BOT, чтобы создать файл."):"Генератор ещё не подключён.");
  allow(form,ok&&Boolean(tg?.initData));
 }catch(_){if(!sessions.get(form)?.job){state(form,"Не удалось проверить доступность генерации.");allow(form,false);}}
}
async function previewFree(form,prompt,model){
 const actualModel=freeMode.get(form)==="public"?"schnell":model;
 const res=await fetch("/api/monteir/free-image",{
  method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,model:actualModel,initData:tg.initData}),cache:"no-store"
 });
 if(!res.ok){
  const info=await res.json().catch(()=>({}));
  const limits={user_daily_limit:"Сегодня ты уже использовал попытку. Попробуй завтра.",daily_capacity:"Общий дневной лимит исчерпан. Попробуй завтра.",request_in_progress:"Генератор занят. Попробуй чуть позже.",pilot_limit:"Пробный лимит исчерпан."};
  throw Error(res.status===429?(limits[info.error]||"Бесплатная квота сейчас недоступна."):res.status===403?"Тест доступен только владельцу.":res.status===401?"Открой приложение заново через Telegram.":"Бесплатная генерация сейчас недоступна.");
 }
 const {mimeType,image}=await res.json();
 if(!["image/png","image/jpeg","image/webp"].includes(mimeType)||typeof image!=="string"||image.length>8*1024*1024)throw Error("Некорректный ответ генератора.");
 const bytes=Uint8Array.from(atob(image), ch=>ch.charCodeAt(0));
 const blob=new Blob([bytes],{type:mimeType});
 const url=URL.createObjectURL(blob);
 freeUrls.set(form,url);
 const img=document.createElement("img");
 img.src=url;img.alt="Изображение, созданное FLUX";
 const link=document.createElement("a");
 link.href=url;link.download="MONTEIR."+({"image/png":"png","image/jpeg":"jpg","image/webp":"webp"}[mimeType]);
 link.textContent="Скачать изображение";
 const title=document.createElement("h3");title.className="ms-result-title";title.textContent="Результат";
 const host=form.parentElement.querySelector(".nx-media-result");
 try{await img.decode();}catch{URL.revokeObjectURL(url);freeUrls.delete(form);throw Error("Не удалось открыть полученное изображение.");}
 host.replaceChildren(title,img,link);
 if(photoOwner(form)){
  const saved=await window.MonteirLocalPhotos?.save(blob,actualModel);
  const local=document.createElement("p");local.className="nx-note";
  local.textContent=saved?"Фото добавлено в «Мои работы» на этом устройстве.":"Фото не удалось сохранить в приложении. Скачай его сейчас.";
  const works=document.createElement("button");works.type="button";works.className="nx-shortcut";
  works.dataset.go="creations";works.textContent="Мои работы";
  host.append(local,works);
  host.scrollIntoView({block:"start",behavior:"instant"});
 }
}
function addCheck(form,session){
 const host=form.parentElement.querySelector(".nx-media-result"), b=document.createElement("button");
 b.type="button";b.className="nx-shortcut";b.textContent="Проверить готовность";
 b.addEventListener("click",()=>{b.disabled=true;void poll(form,session,4);});
 host.replaceChildren(b);
}
async function poll(form,session,attempts){
 for(let i=0;i<attempts;i++){
  if(sessions.get(form)!==session)return;
  if(i)await wait(4500);
  try{
   const value=await api({action:"check",job:session.job});
   if(value.status==="complete"){
    result(form,value);state(form,"Файл готов.");sessions.delete(form);allow(form,true);return;
   }
   if(value.status==="failed"){state(form,"Генерация не завершилась. Попробуйте другое описание.");sessions.delete(form);allow(form,true);return;}
   state(form,value.status==="running"?"Создаём файл…":"Задание в очереди…");
  }catch(e){state(form,e.message);addCheck(form,session);return;}
 }
 state(form,"Задание ещё выполняется. Можно проверить готовность позже.");addCheck(form,session);
}
for(const form of forms) for(const key of form.querySelectorAll?.("[data-polar-prompt]")||[]){
 key.addEventListener("click",()=>{
  const prompt=form.querySelector("[name=prompt]");
  if(!prompt||sessions.has(form))return;
  prompt.value=key.dataset.polarPrompt;prompt.focus();
 });
}

forms.forEach(form=>form.addEventListener("submit",async e=>{
 e.preventDefault();if(!tg?.initData||sessions.has(form))return;
 const kind=form.dataset.media, fields=new FormData(form), prompt=String(fields.get("prompt")||"").trim(), lyrics=String(fields.get("lyrics")||"").trim();
 if(prompt.length<(kind==="music"?10:1)){state(form,"Добавьте более подробное описание.");return;}
 if(kind==="image"&&!freePilot.has(form))return;
 const s={job:null};sessions.set(form,s);allow(form,false);state(form,"Отправляем задание…");
 if(freeUrls.has(form)){URL.revokeObjectURL(freeUrls.get(form));freeUrls.delete(form);}
 form.parentElement.querySelector(".nx-media-result").replaceChildren();
 if(kind==="image"&&freePilot.has(form)){
  const host=form.parentElement.querySelector(".nx-media-result"), loading=document.createElement("p");
  loading.className="ms-generating";loading.textContent="Создаём изображение…";host.replaceChildren(loading);
  try{await previewFree(form,prompt,fields.get("model")||"klein");state(form,"Изображение готово.");}
  catch(err){host.replaceChildren();state(form,err.message||"Не удалось создать изображение.");}
  finally{sessions.delete(form);allow(form,true);}
  return;
 }
 try{const ack=await api({action:"submit",kind,prompt,...(lyrics?{lyrics}:{})});if(typeof ack.job!=="string"||!ack.job)throw Error("Сервер не вернул номер задания.");s.job=ack.job;void poll(form,s,18);}
 catch(err){sessions.delete(form);state(form,err.message||"Не удалось отправить задание.");allow(form,true);}
}));
window.addEventListener("nexus:route",e=>{const form=forms.find(x=>x.dataset.media===e.detail);if(form)void configure(form);});
const current=new URL(location.href).searchParams.get("screen");
const active=forms.find(x=>x.dataset.media===current||!x.closest("[data-view]").hidden);
if(active)void configure(active);
const tasks={write:"Напиши код для этой задачи. Дай короткую инструкцию запуска и один способ проверить результат.",explain:"Объясни этот код по шагам и приведи пример.",debug:"Найди причину проблемы и предложи минимальное исправление. Если контекста не хватает, уточни.",tests:"Предложи и напиши тесты для этого кода. Выдели граничные случаи."};
document.querySelectorAll("[data-code-task]").forEach(b=>b.addEventListener("click",()=>{
 const field=document.getElementById("nx-code-prompt"), text=field.value.trim();
 if(!text){document.getElementById("nx-code-status").textContent="Добавь описание или вставь код.";field.focus();return;}
 window.NexusUI.openChat(tasks[b.dataset.codeTask]+"\n\n"+text);
}));
document.getElementById("nx-voice-chat").addEventListener("click",()=>{
 const speak=document.getElementById("speak");
 if("speechSynthesis" in window){
  speak.checked=true;speak.dispatchEvent(new Event("change"));
 }
 window.NexusUI.openChat();
 if(!("speechSynthesis" in window))document.getElementById("status").textContent="На этом устройстве озвучивание недоступно.";
});
})();
