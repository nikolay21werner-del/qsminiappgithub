(()=>{
"use strict";
const tg=window.Telegram?.WebApp;
const box=document.getElementById("au-photo-history");
const uid=tg?.initDataUnsafe?.user?.id;
const models={podcast:"Видеоподкаст MONTEIR",key:"Однотонный фон",resize:"Размер и формат фото",schnell:"FLUX.1 Schnell",klein:"FLUX.2 klein",portrait:"Карта персонажа",beat:"Бит MONTEIR",motion:"Движение кадра"};
const category={podcast:"video",key:"image",resize:"image",schnell:"image",klein:"image",portrait:"image",beat:"music",motion:"video"};
const ext={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","audio/wav":"wav","video/mp4":"mp4","video/webm":"webm"};
const limit=36, maxBytes=96*1024*1024;
let epoch=0, filter="all", folder="all", visibility="all", modelFilter="all", pinsOnly=false, opening, urls=[];
const folderKey="monteir-work-folders-"+uid;
const folders=()=>{try{const x=JSON.parse(localStorage.getItem(folderKey)||"[]");return Array.isArray(x)?x.filter(v=>typeof v==="string"&&v.length<=32).slice(0,8):[];}catch{return [];}};
const addOption=(sel,value,label)=>{const o=document.createElement("option");o.value=value;o.textContent=label;sel.append(o);};
function strip(text){const p=document.createElement("p");p.className="nx-note";p.textContent=text;return p;}
function selector(rows){
 const block=document.createElement("div");block.className="au-folders";
 const vis=document.createElement("div");vis.className="mx-filters";vis.setAttribute("role","group");vis.setAttribute("aria-label","Видимость файлов");
 for(const [id,title] of [["all","Все"],["public","Публичные"],["private","Приватные"]]){
  const b=document.createElement("button");b.type="button";b.textContent=title;b.setAttribute("aria-pressed",String(visibility===id));
  b.addEventListener("click",()=>{visibility=id;void render()});vis.append(b);
 }
 const pinMode=document.createElement("button");pinMode.type="button";pinMode.textContent="Закреплённые";pinMode.setAttribute("aria-pressed",String(pinsOnly));
 pinMode.addEventListener("click",()=>{pinsOnly=!pinsOnly;void render()});vis.append(pinMode);
 block.append(vis);
 const modelLabel=document.createElement("label"), modelChoice=document.createElement("select");
 modelLabel.textContent="Модель или инструмент";modelChoice.className="nx-input";modelChoice.setAttribute("aria-label","Модель или инструмент");
 addOption(modelChoice,"all","Все модели");
 const present=new Set(rows.map(r=>r.model).filter(k=>Object.hasOwn(models,k)));
 if(modelFilter!=="all"&&!present.has(modelFilter))modelFilter="all";
 for(const k of present)addOption(modelChoice,k,models[k]);
 modelChoice.value=modelFilter;modelChoice.addEventListener("change",()=>{modelFilter=modelChoice.value;void render()});
 modelLabel.append(modelChoice);block.append(modelLabel);
 const label=document.createElement("label"), pick=document.createElement("select");
 label.textContent="Категория";pick.className="nx-input";pick.setAttribute("aria-label","Категория работ");
 const names=folders();
 addOption(pick,"all","Все категории");addOption(pick,"uncategorized","Без категории");addOption(pick,"trash","Корзина");
 for(const name of names)addOption(pick,"group:"+name,name);
 pick.value=folder;
 pick.addEventListener("change",()=>{folder=pick.value;void render();});
 label.append(pick);block.append(label);
 const settings=document.createElement("details");settings.className="au-workspace-details";
 const title=document.createElement("summary");title.textContent="Настроить категории";
 const form=document.createElement("form"), input=document.createElement("input"), add=document.createElement("button"), note=strip("");
 form.className="au-folders-form";input.className="nx-input";input.setAttribute("aria-label","Название категории");input.placeholder="Название категории";input.required=true;input.maxLength=32;
 add.type="submit";add.className="nx-shortcut";add.textContent="Добавить";
 note.setAttribute("role","status");form.append(input,add,note);
 form.addEventListener("submit",e=>{
  e.preventDefault();const name=input.value.trim().replace(/\s+/gu," "), all=folders();
  if(!name||name.length>32){note.textContent="Введи название до 32 символов.";return;}
  if(all.some(v=>v.toLocaleLowerCase("ru")===name.toLocaleLowerCase("ru"))){note.textContent="Такая категория уже есть.";return;}
  if(all.length>=8){note.textContent="Доступно до восьми категорий.";return;}
  try{localStorage.setItem(folderKey,JSON.stringify([...all,name]));void render();}
  catch{note.textContent="Не удалось сохранить категорию на устройстве.";}
 });
 settings.append(title,form);block.append(settings);
 return block;
}
function updateRecord(open,record,attrs,report){
 const tx=open.transaction("works","readwrite"), store=tx.objectStore("works"), req=store.get(record.key);
 req.onsuccess=()=>{if(req.result)store.put({...req.result,...attrs});};
 tx.oncomplete=()=>void render();tx.onerror=tx.onabort=()=>report("Не удалось обновить работу.");
}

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
async function readAll(open){
 const dbi=open||await db();
 return new Promise((resolve,reject)=>{
  const req=dbi.transaction("works").objectStore("works").getAll();
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
async function stats(){
 const rows=await readAll(), active=rows.filter(x=>x.trashed!==true);
 return {limit,maxBytes,active:active.length,trash:rows.length-active.length,pinned:active.filter(x=>x.pinned).length,bytes:rows.reduce((n,r)=>n+(r.blob?.size||0),0)};
}
async function save(blob,model){
 if(!allowed()||!(blob instanceof Blob)||!ext[blob.type]||blob.size>8*1024*1024||!Object.hasOwn(models,model))return false;
 try{
  const open=await db();
  const inserted=await new Promise((resolve,reject)=>{
   const tx=open.transaction("works","readwrite"), store=tx.objectStore("works");
   let added=false;
   const items=store.getAll();
   items.onsuccess=()=>{
    if(items.result.length>=limit||items.result.reduce((n,r)=>n+(r.blob?.size||0),blob.size)>maxBytes)return;
    store.add({blob,model,created:Date.now()});added=true;
   };
   tx.oncomplete=()=>resolve(added);tx.onerror=tx.onabort=()=>reject(tx.error);
  });
  if(inserted)window.dispatchEvent(new CustomEvent("monteir:local-saved",{detail:model}));
  return inserted;
 }catch{return false;}
}
function exportPanel(rows){
 const block=document.createElement("div");block.className="mp-premium-export";
 const b=document.createElement("button"), note=strip("");
 b.className="nx-shortcut";b.type="button";b.textContent="Скачать архив ZIP";b.disabled=!rows.length;
 note.setAttribute("role","status");block.append(b,note);
 b.addEventListener("click",async()=>{
  b.disabled=true;note.textContent="Собираем архив…";
  try{
   const meta=[], entries=[];
   for(const r of rows){
    if(!Number.isSafeInteger(r.key)||r.key<1)continue;
    const filename="MONTEIR-"+r.key+"."+ext[r.blob.type];
    meta.push({file:filename,tool:models[r.model],category:r.folder||null,pinned:r.pinned===true,created:new Date(r.created).toISOString()});
    entries.push({name:filename,blob:r.blob,created:r.created});
   }
   if(!entries.length)throw Error("Нет файлов для скачивания.");
   entries.push({name:"MONTEIR-index.json",blob:new Blob([JSON.stringify({version:1,works:meta},null,2)],{type:"application/json"})});
   const zip=await window.MonteirArchive.createZip(entries);
   if(!block.isConnected)return;
   note.textContent="Архив готов: файлов "+meta.length+".";
   const url=URL.createObjectURL(zip), a=document.createElement("a");
   a.href=url;a.download="MONTEIR-works.zip";a.textContent="Скачать ZIP";a.className="nx-shortcut";
   block.querySelector("a")?.remove();block.insertBefore(a,note);
   a.click();
   setTimeout(()=>{URL.revokeObjectURL(url);a.remove()},60000);
  }catch(e){if(block.isConnected)note.textContent=e.message||"Не удалось собрать архив."}
  finally{if(block.isConnected)b.disabled=false}
 });
 return block;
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
  const open=await db(), rows=await readAll(open);
  if(mine!==epoch)return;
  const heading=document.createElement("h3");heading.textContent="Файлы на этом устройстве";
  const controls=selector(rows);
  const note=document.createElement("p");note.className="nx-note";note.textContent="До 36 работ. Архив включает работы текущей выборки. Файлы не публикуются и не синхронизируются.";
  const list=document.createElement("div");list.className="au-photo-worklist";
  const active=[];
  for(const record of rows.sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned))||b.created-a.created||b.key-a.key)){
   if(pinsOnly&&!record.pinned)continue;
   if(visibility==="public"||(modelFilter!=="all"&&record.model!==modelFilter))continue;
   if(!(record.blob instanceof Blob)||!ext[record.blob.type]||!Object.hasOwn(models,record.model))continue;
   const kind=category[record.model];if(!kind||(filter!=="all"&&filter!==kind))continue;
   if(folder==="trash"?record.trashed!==true:record.trashed===true)continue;
   if(folder==="uncategorized"&&record.folder)continue;
   if(folder.startsWith("group:")&&record.folder!==folder.slice(6))continue;
   if(!record.trashed)active.push(record);
   const url=URL.createObjectURL(record.blob);urls.push(url);
   const item=document.createElement("figure"), img=document.createElement(kind==="image"?"img":kind==="music"?"audio":"video"), caption=document.createElement("figcaption"), link=document.createElement("a");
   img.src=url; if(kind==="image"){img.alt="Сохранённое изображение MONTEIR";img.loading="lazy";}else{img.controls=true;img.preload="metadata";img.playsInline=true;}
   caption.textContent=models[record.model]+" · "+new Date(record.created).toLocaleDateString("ru-RU");
   link.href=url;link.download="MONTEIR-"+record.key+"."+ext[record.blob.type];link.className="nx-shortcut";link.textContent="Скачать файл";
   const remove=document.createElement("button");remove.className="nx-shortcut";remove.type="button";
   remove.textContent=record.trashed?"Удалить навсегда":"В корзину";
   const report=text=>{caption.textContent=text;remove.disabled=false;};
   remove.addEventListener("click",()=>{
    if(!record.trashed){remove.disabled=true;updateRecord(open,record,{trashed:true},report);return;}
    if(!window.confirm("Удалить файл из корзины навсегда?"))return;
    remove.disabled=true;
    const tx=open.transaction("works","readwrite");tx.objectStore("works").delete(record.key);
    tx.oncomplete=()=>void render();
    tx.onerror=tx.onabort=()=>report("Не удалось удалить файл.");
   });
   item.append(img,caption,link,remove);
   if(!record.trashed){
    const pin=document.createElement("button");pin.type="button";pin.className="nx-shortcut mp-work-pin";pin.textContent=record.pinned?"Открепить":"Закрепить";pin.setAttribute("aria-pressed",String(Boolean(record.pinned)));
    pin.addEventListener("click",()=>{pin.disabled=true;updateRecord(open,record,{pinned:!record.pinned},text=>{caption.textContent=text;pin.disabled=false})});item.append(pin);
   }
   if(record.trashed){
    const restore=document.createElement("button");restore.className="nx-shortcut";restore.type="button";restore.textContent="Восстановить";
    restore.addEventListener("click",()=>updateRecord(open,record,{trashed:false},report));item.append(restore);
   }else if(folders().length){
    const sel=document.createElement("select");sel.className="nx-input";sel.setAttribute("aria-label","Категория файла");
    addOption(sel,"","Без категории");for(const name of folders())addOption(sel,name,name);
    sel.value=record.folder||"";
    sel.addEventListener("change",()=>updateRecord(open,record,{folder:sel.value},report));item.append(sel);
   }
   list.append(item);
  }
  box.dataset.hasPhotos=String(Boolean(list.childElementCount));
  if(!list.childElementCount)note.textContent=visibility==="public"?"Публикация личных файлов в ленту пока не подключена.":modelFilter!=="all"?"Нет подходящих работ для выбранной модели.":folder==="trash"?"Корзина пуста.":folder==="all"?"Здесь появятся созданные файлы. Ничего не публикуется автоматически.":"В этой категории пока нет работ.";
  box.replaceChildren(heading,controls,note,exportPanel(active),list);
 }catch{
  if(mine===epoch){const p=document.createElement("p");p.className="nx-note";p.textContent="Хранилище недоступно. После генерации скачай файл сразу.";box.replaceChildren(p);}
 }
}
window.MonteirLocalPhotos=Object.freeze({save,stats});
window.addEventListener("nexus:route",()=>void render());
window.addEventListener("monteir:aurora-ready",()=>void render());
document.querySelectorAll("[data-mx-history]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.mxHistory;void render();}));
})();
