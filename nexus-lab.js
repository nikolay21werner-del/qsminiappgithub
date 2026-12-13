(()=>{
"use strict";
const q=id=>document.getElementById(id), form=q("nf-lab");
if(!form)return;
const tg=window.Telegram?.WebApp;
const modeNames={textimage:"Текст → фото",portrait:"Фото → фото",textvideo:"Текст → видео",refvideo:"Видео по референсам",music:"Музыка"};
let mode="textimage", connected=false, loading=false, quote=null, busy=false, job=null, generation=0, preparing=0;
let photos=[], refs={image:"",video:"",audio:""};
const jobs={};
const state=msg=>q("nf-status").textContent=msg;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const text=(id,msg)=>q(id).textContent=msg;
const errors={reels_not_enabled:"Генерация пока не подключена.",estimate_unavailable:"Провайдер не дал полную цену. Задание не запущено.",
 over_budget:"Оценка выше установленного лимита.",quote_expired:"Цена устарела. Запроси новую оценку.",
 quote_used:"Это подтверждение уже было использовано.",telegram_required:"Открой Mini App через Telegram.",
 reels_access_denied:"Генерация пока доступна только участникам теста.",invalid_reference:"Один из референсов не принят.",
 invalid_photo:"Проверь формат и количество фото.",job_missing:"Задание или ссылка истекли.",rate_limited:"Подожди минуту перед новым запросом.",
 provider_failed:"Задание не завершилось на стороне провайдера.",provider_submit_failed:"Запуск не подтверждён. Не повторяй запрос сразу."};
function api(body){
 return fetch("/api/ai/reels",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},
  body:JSON.stringify({...body,initData:tg?.initData||""}),cache:"no-store",credentials:"same-origin"})
 .then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok){const e=Error(errors[d.error]||"Не удалось выполнить запрос.");e.status=r.status;e.code=d.error;throw e;}return d;});
}
function isReady(){return connected&&Boolean(tg?.initData)&&(!["portrait","refvideo"].includes(mode)||(mode==="portrait"?photos.length>0:Boolean(refs.image||refs.video)));}
function controls(){
 q("nf-quote").disabled=busy||Boolean(job)||preparing>0||!isReady();
 q("nf-submit").hidden=!quote||busy||Boolean(job);
 for(const b of document.querySelectorAll("[data-lab-mode]"))b.disabled=busy||Boolean(job);
}
function cancelQuote(clear=true){generation++;quote=null;if(clear&&!job&&!busy)state("");controls();}
async function capabilities(){
 if(loading)return;loading=true;
 try{
  const r=await fetch("/api/ai/reels",{headers:{Accept:"application/json"},cache:"no-store"});connected=r.ok&&Boolean((await r.json()).enabled);
  text("nf-cap",!connected?"Генерация не подключена. Коллажи уже можно делать бесплатно.":tg?.initData?"Готово к работе":"Открой Mini App в Telegram, чтобы запустить генерацию.");
 }catch{connected=false;text("nf-cap","Не удалось проверить доступ.");}finally{loading=false;controls();}
}
function pick(next){
 if(!Object.hasOwn(modeNames,next)||busy||job)return;
 mode=next;cancelQuote();q("nf-result").replaceChildren();
 const video=mode==="textvideo"||mode==="refvideo";
 const flags={".nf-video-only":video,".nf-image-only":mode==="textimage"||mode==="portrait",
 ".nf-music-only":mode==="music",".nf-ref-only":mode==="refvideo",".nf-portrait-only":mode==="portrait",".nf-ratio":mode!=="music"};
 for(const [selector,show] of Object.entries(flags))form.querySelectorAll(selector).forEach(n=>n.hidden=!show);
 document.querySelectorAll("[data-lab-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.labMode===mode)));
 controls();
}
function dataUrl(blob){
 return new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(String(reader.result||""));reader.onerror=()=>no(Error("Не удалось открыть файл."));reader.readAsDataURL(blob);});
}
async function loadImage(file){
 if(!file||file.size>20_000_000||!/^image\/(?:jpeg|png|webp)$/.test(file.type))throw Error("Нужен JPEG, PNG или WebP до 20 МБ.");
 const url=URL.createObjectURL(file), image=new Image();
 try{
  await new Promise((ok,no)=>{image.onload=ok;image.onerror=()=>no(Error("Не удалось открыть фото."));image.src=url;});
  if(!image.naturalWidth||!image.naturalHeight)throw Error("Фото пустое.");
  if(image.naturalWidth*image.naturalHeight>32000000)throw Error("Выбери фото до 32 мегапикселей.");
  return image;
 }finally{URL.revokeObjectURL(url);}
}
async function jpeg(file){
 const img=await loadImage(file), scale=Math.min(1,1100/Math.max(img.naturalWidth,img.naturalHeight));
 const c=document.createElement("canvas");c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
 const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
 const src=c.toDataURL("image/jpeg",.76);if(src.length>820_000)throw Error("Фото слишком большое даже после сжатия.");return src;
}
q("nf-photos").addEventListener("change",async e=>{
 const seq=(jobs.photos||0)+1;jobs.photos=seq;photos=[];cancelQuote();preparing++;controls();
 try{
  const list=[...e.target.files];
  if(list.length>3)throw Error("Выбери не больше трёх фото.");
  const arr=await Promise.all(list.map(jpeg));if(jobs.photos!==seq)return;
  photos=arr;text("nf-photos-note",arr.length?"Подготовлено фото: "+arr.length+". Отправки не было.":"Фото не выбраны.");
 }catch(e){if(jobs.photos===seq)text("nf-photos-note",e.message);}finally{preparing--;controls();}
});
for(const k of ["image","video","audio"])q("nf-ref"+k).addEventListener("change",async e=>{
 const seq=(jobs[k]||0)+1;jobs[k]=seq;refs[k]="";cancelQuote();preparing++;controls();
 try{
  const f=e.target.files?.[0];if(!f){text("nf-ref-note","Обновили референсы.");return;}
  if(k!=="image"&&f.size>1_900_000)throw Error("Слишком большой файл. Выбери короткий отрывок до 1,9 МБ.");
  const t=k==="video"&&/\.mp4$/i.test(f.name)?"video/mp4":k==="audio"&&/\.mp3$/i.test(f.name)?"audio/mpeg":k==="audio"&&/\.m4a$/i.test(f.name)?"audio/mp4":f.type;
  if((k==="video"&&t!=="video/mp4")||(k==="audio"&&!["audio/mpeg","audio/mp4"].includes(t)))throw Error("Нужен MP4 для видео, MP3 или M4A для звука.");
  const src=k==="image"?await jpeg(f):await dataUrl(f.slice(0,f.size,t));if(jobs[k]!==seq)return;
  if(Object.values(refs).reduce((n,s)=>n+s.length,0)+src.length>2_500_000)throw Error("Общий размер слишком велик. Укороти клип или звук.");
  refs[k]=src;text("nf-ref-note","Подготовлено файлов: "+Object.values(refs).filter(Boolean).length+". Отправки не было.");
 }catch(e){if(jobs[k]===seq)text("nf-ref-note",e.message);}finally{preparing--;controls();}
});
function payload(){
 const p={step:mode,prompt:q("nf-prompt").value.trim(),ratio:q("nf-format").value,model:q("nf-model").value};
 if(mode==="music"){p.lyrics=q("nf-lyrics").value.trim();p.vocals=Boolean(p.lyrics);}
 if(mode==="portrait"){p.refs=photos.length;p.images=photos.slice();}
 if(mode==="textvideo"||mode==="refvideo"){
  p.seconds=Number(q("nf-duration").value);p.quality=q("nf-quality").value;p.aud=q("nf-sound").checked;
  if(mode==="refvideo"){
   p.mask=(refs.image?1:0)+(refs.video?2:0)+(refs.audio?4:0);
   if(refs.image)p.refImage=refs.image;if(refs.video)p.refVideo=refs.video;if(refs.audio)p.refAudio=refs.audio;
  }
 }
 return p;
}
function safeFile(raw){
 try{const u=new URL(String(raw));return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&!u.hash&&/^(?:[a-z0-9-]+\.)?fal\.media$/i.test(u.hostname)&&u.pathname.startsWith("/files/")?u.href:null;}catch{return null;}
}
function result(d,step){
 const url=safeFile(d.url);if(!url)throw Error("Результат не получен.");
 const isImage=step==="textimage"||step==="portrait", tag=isImage?"img":step==="music"?"audio":"video", node=document.createElement(tag), a=document.createElement("a");
 node.src=url;if(isImage){node.alt="Готовое изображение";}else{node.controls=true;node.preload="metadata";if(tag==="video")node.playsInline=true;}
 a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Открыть файл и сохранить ›";
 q("nf-result").replaceChildren(node,a);
 window.dispatchEvent(new CustomEvent("nexus:creation",{detail:{kind:isImage?"image":step==="music"?"music":"video",url}}));
}
function resume(id,step){
 const b=document.createElement("button");b.type="button";b.className="nx-shortcut";b.textContent="Проверить готовность";
 b.addEventListener("click",()=>{b.remove();void poll(id,step,6);});q("nf-result").append(b);
}
async function poll(id,step,max){
 for(let i=0;i<max;i++){
  if(i)await wait(5200);
  if(job!==id)return;
  try{
   const d=await api({action:"check",job:id});if(d.status==="complete"){result(d,step);job=null;state("Файл готов.");controls();return;}
   state(d.status==="running"?"Создаём файл…":"Задание в очереди…");
  }catch(e){
   state(e.message);
   if(e.status===410||e.code==="provider_failed"||e.message==="Результат не получен."){job=null;controls();}
   else resume(id,step);
   return;
  }
 }
 state("Пока не готово. Можно проверить чуть позже.");resume(id,step);
}
form.addEventListener("submit",async e=>{
 e.preventDefault();if(!isReady()||busy||job)return;
 const value=payload();if(!value.prompt){state("Напиши, что сделать.");return;}
 const seq=++generation;quote=null;busy=true;controls();state("Уточняем цену…");
 try{
  const d=await api({action:"quote",step:value.step,model:value.model,seconds:value.seconds,ratio:value.ratio,refs:value.refs,quality:value.quality,vocals:value.vocals,aud:value.aud,mask:value.mask});
  if(seq!==generation)return;
  if(!Number.isFinite(d.estimateUsd)||typeof d.quote!=="string")throw Error("Оценка недоступна.");
  const price=new Intl.NumberFormat("ru-RU",{style:"currency",currency:"USD",maximumFractionDigits:4}).format(d.estimateUsd);
  quote={value,token:d.quote};text("nf-submit","Запустить · ≈ "+price);state("Оценка: "+price+". Отправка только после подтверждения.");
 }catch(e){if(seq===generation)state(e.message);}finally{busy=false;controls();}
});
q("nf-submit").addEventListener("click",async()=>{
 if(!quote||job||busy)return;
 const data=quote;quote=null;busy=true;controls();state("Отправляем задание…");
 try{const d=await api({action:"submit",quote:data.token,...data.value});
  if(typeof d.job!=="string"||!d.job)throw Error("Запуск не подтверждён. Не повторяй его сразу.");
  job=d.job;q("nf-result").replaceChildren();void poll(job,data.value.step,16);
 }catch(e){state(e.message==="Failed to fetch"?"Связь прервалась. Не повторяй запрос сразу.":e.message);}
 finally{busy=false;controls();}
});
for(const b of document.querySelectorAll("[data-lab-pick],[data-lab-mode]"))b.addEventListener("click",()=>pick(b.dataset.labPick||b.dataset.labMode));
form.querySelectorAll("textarea,select,input[type=checkbox]").forEach(e=>e.addEventListener("input",()=>cancelQuote()));
window.NexusLabDraft=Object.freeze({
  prepareTemplate:async(file,prompt,ratio)=>{
   if(busy||job)throw Error("Дождись завершения текущего задания.");
   if(!["9:16","1:1","16:9"].includes(ratio))throw Error("Выбери формат кадра.");
   const seq=(jobs.photos||0)+1;jobs.photos=seq;preparing++;controls();
   try{
    const img=await jpeg(file);
    if(jobs.photos!==seq||busy||job)throw Error("Данные изменились. Подготовь фото ещё раз.");
    pick("portrait");q("nf-photos").value="";photos=[img];
    q("nf-model").value="nano";q("nf-format").value=ratio;q("nf-prompt").value=String(prompt||"").slice(0,450);
    text("nf-photos-note","Подготовлено фото: 1. Отправки не было.");
   }finally{preparing--;controls();}
  },
  preparePortrait:async(files,prompt)=>{
   if(busy||job)throw Error("Дождись завершения текущего задания.");
   if(!Array.isArray(files)||files.length<2||files.length>3)throw Error("Нужны референс и одно или два своих фото.");
   const seq=(jobs.photos||0)+1;jobs.photos=seq;preparing++;controls();
   try{
    const arr=await Promise.all(files.map(jpeg));
    if(jobs.photos!==seq||busy||job)throw Error("Данные изменились. Подготовь фото ещё раз.");
    pick("portrait");q("nf-photos").value="";photos=arr;q("nf-prompt").value=String(prompt||"").slice(0,450);
    text("nf-photos-note","Подготовлено фото: "+arr.length+". Первое — референс. Отправки не было.");
   }finally{preparing--;controls();}
  },
  read:()=>({mode,prompt:q("nf-prompt").value.trim().slice(0,450),lyrics:mode==="music"?q("nf-lyrics").value.trim().slice(0,3500):"",
   model:q("nf-model").value,ratio:q("nf-format").value,seconds:Number(q("nf-duration").value),quality:q("nf-quality").value,aud:q("nf-sound").checked}),
  load:(d={})=>{
   if(busy||job)return false;
   pick(Object.hasOwn(modeNames,d.mode)?d.mode:"textimage");
   photos=[];refs={image:"",video:"",audio:""};for(const k of ["photos","image","video","audio"])jobs[k]=(jobs[k]||0)+1;
   for(const id of ["nf-photos","nf-refimage","nf-refvideo","nf-refaudio"])q(id).value="";
   text("nf-photos-note","");text("nf-ref-note","");
   q("nf-prompt").value=String(d.prompt||"").slice(0,450);q("nf-lyrics").value=String(d.lyrics||"").slice(0,3500);
   q("nf-model").value=d.model==="sunburst"?"sunburst":"nano";
   q("nf-format").value=["9:16","1:1","16:9"].includes(d.ratio)?d.ratio:"9:16";
   q("nf-duration").value=[5,8,15,30].includes(d.seconds)?String(d.seconds):"5";
   q("nf-quality").value=d.quality==="480p"?"480p":"720p";q("nf-sound").checked=d.aud===true;
   cancelQuote();return true;
  }
});
window.addEventListener("nexus:route",e=>{if(e.detail==="lab")void capabilities();});
pick(mode);if(!q("view-lab").hidden)void capabilities();

let collage=[], collageUrl="", collageSeq=0;
const order=q("nf-collage-order"), out=q("nf-collage-out");
function showOrder(){
 order.replaceChildren();
 collage.forEach((f,i)=>{
  const row=document.createElement("div"), n=document.createElement("span");
  row.className="nf-order-row";n.textContent=(i+1)+". "+f.name;row.append(n);
  for(const [offset,label,sign] of [[-1,"Выше","↑"],[1,"Ниже","↓"]]){
   const b=document.createElement("button");b.type="button";b.className="nx-shortcut";b.textContent=sign;b.setAttribute("aria-label",label+" / "+(i+1));
   b.disabled=i+offset<0||i+offset>=collage.length;b.addEventListener("click",()=>{[collage[i],collage[i+offset]]=[collage[i+offset],collage[i]];showOrder();});row.append(b);
  }order.append(row);
 });
 q("nf-collage-build").disabled=collage.length<2;
}
q("nf-collage-files").addEventListener("change",e=>{
 ++collageSeq;collage=[...e.target.files].slice(0,9);out.replaceChildren();
 if(collageUrl){URL.revokeObjectURL(collageUrl);collageUrl="";}
 showOrder();text("nf-collage-status",collage.length?"Выбрано фото: "+collage.length+". Можно поменять порядок.":"Фото не выбраны.");
});
q("nf-collage-build").addEventListener("click",async()=>{
 const seq=++collageSeq, files=collage.slice();q("nf-collage-build").disabled=true;
 try{
  const images=await Promise.all(files.map(loadImage));if(seq!==collageSeq)return;
  const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1080;
  const c=canvas.getContext("2d");c.fillStyle="#150b20";c.fillRect(0,0,1080,1080);
  images.forEach((im,i)=>{const x=(i%3)*360+4,y=Math.floor(i/3)*360+4,e=Math.min(im.width,im.height);
   c.drawImage(im,(im.width-e)/2,(im.height-e)/2,e,e,x,y,352,352);});
  const blob=await new Promise(ok=>canvas.toBlob(ok,"image/jpeg",.88));if(seq!==collageSeq)return;
  if(!blob)throw Error("Не удалось сохранить коллаж.");
  if(collageUrl)URL.revokeObjectURL(collageUrl);
  collageUrl=URL.createObjectURL(blob);
  const im=document.createElement("img"), a=document.createElement("a");im.src=collageUrl;im.alt="Готовый коллаж 3 на 3";
  a.href=collageUrl;a.download="nexus-collage.jpg";a.textContent="Сохранить JPG";
  out.replaceChildren(im,a);text("nf-collage-status","Готово. Фото не отправлялись с телефона.");
 }catch(e){if(seq===collageSeq)text("nf-collage-status",e.message);}finally{if(seq===collageSeq)showOrder();}
});
async function starsApi(action,extra){
 const r=await fetch("/api/ai/media?view=stars-test",{method:"POST",headers:{"Content-Type":"application/json"},
 body:JSON.stringify({action,...extra,initData:tg?.initData||""}),cache:"no-store"});
 if(!r.ok)throw Error("Доступно только в отдельном тестовом Telegram.");
 return r.json();
}
async function wallet(){
 const test=q("nf-stars-test"), pay=q("nf-stars-invoice");
 try{
  const r=await fetch("/api/ai/media?view=stars-test",{cache:"no-store"}), d=await r.json();
  if(!r.ok||!d.enabled||d.sandboxOnly!==true){test.hidden=true;return;}
  test.hidden=false;
  const data=await starsApi("balance");
  text("nf-stars-state","Тестовый баланс: "+data.credits+" кредитов. Реальных списаний нет.");
  pay.disabled=typeof tg?.openInvoice!=="function";
 }catch(e){if(!test.hidden)text("nf-stars-state",e.message);pay.disabled=true;}
}
q("nf-stars-invoice").addEventListener("click",async()=>{
 const b=q("nf-stars-invoice");b.disabled=true;
 try{
  const d=await starsApi("invoice",{pack:"test-pack"});
  if(d.sandboxOnly!==true||!/^https:\/\/t\.me\/(?:\$[A-Za-z0-9_-]+|invoice\/[A-Za-z0-9_-]+)$/.test(d.link||""))throw Error("Тестовый счёт не подтверждён.");
  tg.openInvoice(d.link,status=>{if(status==="paid")void wallet();else b.disabled=false;});
 }catch(e){text("nf-stars-state",e.message);b.disabled=false;}
});
window.addEventListener("nexus:route",e=>{if(e.detail==="wallet")void wallet();});
if(!q("view-wallet").hidden)void wallet();
})();