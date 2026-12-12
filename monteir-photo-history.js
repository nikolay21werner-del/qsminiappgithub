(()=>{
"use strict";
const tg=window.Telegram?.WebApp;
const box=document.getElementById("au-photo-history");
const uid=tg?.initDataUnsafe?.user?.id;
const models={schnell:"FLUX.1 Schnell",klein:"FLUX.2 klein",portrait:"Карта персонажа",beat:"Бит MONTEIR",motion:"Движение кадра"};
const category={schnell:"image",klein:"image",portrait:"image",beat:"music",motion:"video"};
const ext={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","audio/wav":"wav","video/mp4":"mp4","video/webm":"webm"};
const limit=12;
let epoch=0, filter="all", opening, urls=[];
const allowed=()=>Boolean(box&&tg?.initData&&Number.isSafeInteger(uid)&&uid>0&&document.body.classList.contains("monteir-aurora"));
function db(){
 if(!allowed())return Promise.reject(Error("not_available"));
 if(!opening)opening=new Promise((resolve,reject)=>{
  const req=indexedDB.open("monteir-photo-works-"+uid,1);
  req.onupgradeneeded=()=>req.result.createObjectStore("works",{keyPath:"key",autoIncrement:true});
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("storage_blocked"));req.onsuccess=()=>resolve(req.result);
 }).catch(err=>{opening=null;throw err;});
 return opening;
}
async function save(blob,model){
 if(!allowed()||!(blob instanceof Blob)||!ext[blob.type]||blob.size>8*1024*1024||!Object.hasOwn(models,model))return false;
 try{
  const open=await db();
  await new Promise((resolve,reject)=>{
   const tx=open.transaction("works","readwrite"), store=tx.objectStore("works");
   store.add({blob,model,created:Date.now()});
   const keys=store.getAllKeys();
   keys.onsuccess=()=>{for(const key of keys.result.slice(0,-limit))store.delete(key);};
   tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error);
  });
  return true;
 }catch{return false;}
}
function clear(){
 for(const url of urls)URL.revokeObjectURL(url);
 urls=[];if(box){box.replaceChildren();delete box.dataset.hasPhotos;}
}
async function render(){
 const mine=++epoch;
 if(!box||!allowed()||box.closest("[data-view]")?.hidden){
  if(box)box.hidden=true;clear();return;
 }
 clear();box.hidden=false;
 try{
  const open=await db(), rows=await new Promise((resolve,reject)=>{
   const request=open.transaction("works").objectStore("works").getAll();
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
  if(mine!==epoch)return;
  const heading=document.createElement("h3");heading.textContent="Файлы на этом устройстве";
  const note=document.createElement("p");note.className="nx-note";note.textContent="До 12 работ. Не публикуются и не синхронизируются.";
  const list=document.createElement("div");list.className="au-photo-worklist";
  for(const record of rows.reverse()){
   if(!(record.blob instanceof Blob)||!ext[record.blob.type]||!Object.hasOwn(models,record.model))continue;
   const kind=category[record.model];if(!kind||(filter!=="all"&&filter!==kind))continue;
   const url=URL.createObjectURL(record.blob);urls.push(url);
   const item=document.createElement("figure"), img=document.createElement(kind==="image"?"img":kind==="music"?"audio":"video"), caption=document.createElement("figcaption"), link=document.createElement("a");
   img.src=url; if(kind==="image"){img.alt="Сохранённое изображение MONTEIR";img.loading="lazy";}else{img.controls=true;img.preload="metadata";img.playsInline=true;}
   caption.textContent=models[record.model]+" · "+new Date(record.created).toLocaleDateString("ru-RU");
   link.href=url;link.download="MONTEIR-"+record.key+"."+ext[record.blob.type];link.className="nx-shortcut";link.textContent="Скачать файл";
   const remove=document.createElement("button");remove.className="nx-shortcut";remove.type="button";remove.textContent="Удалить";
   remove.addEventListener("click",()=>{
    if(!window.confirm("Удалить файл из «Моих работ» на этом устройстве?"))return;
    remove.disabled=true;
    const tx=open.transaction("works","readwrite");tx.objectStore("works").delete(record.key);
    tx.oncomplete=()=>void render();
    tx.onerror=tx.onabort=()=>{remove.disabled=false;caption.textContent="Не удалось удалить файл."};
   });
   item.append(img,caption,link,remove);list.append(item);
  }
  box.dataset.hasPhotos=String(Boolean(list.childElementCount));
  if(!list.childElementCount)note.textContent="Здесь появятся созданные файлы. Ничего не публикуется автоматически.";
  box.replaceChildren(heading,note,list);
 }catch{
  if(mine===epoch){const p=document.createElement("p");p.className="nx-note";p.textContent="Хранилище недоступно. После генерации скачай файл сразу.";box.replaceChildren(p);}
 }
}
window.MonteirLocalPhotos=Object.freeze({save});
window.addEventListener("nexus:route",()=>void render());
window.addEventListener("monteir:aurora-ready",()=>void render());
document.querySelectorAll("[data-mx-history]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.mxHistory;void render();}));
})();
