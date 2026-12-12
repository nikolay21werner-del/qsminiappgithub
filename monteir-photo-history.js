(()=>{
"use strict";
const tg=window.Telegram?.WebApp;
const box=document.getElementById("au-photo-history");
const uid=tg?.initDataUnsafe?.user?.id;
const models={podcast:"Видеоподкаст MONTEIR",key:"Однотонный фон",resize:"Размер и формат фото",schnell:"FLUX.1 Schnell",klein:"FLUX.2 klein",portrait:"Карта персонажа",beat:"Бит MONTEIR",motion:"Движение кадра"};
const category={podcast:"video",key:"image",resize:"image",schnell:"image",klein:"image",portrait:"image",beat:"music",motion:"video"};
const ext={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","audio/wav":"wav","video/mp4":"mp4","video/webm":"webm"};
const limit=12;
let epoch=0, filter="all", folder="all", visibility="all", modelFilter="all", opening, urls=[];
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
  window.dispatchEvent(new CustomEvent("monteir:local-saved",{detail:model}));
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
  const controls=selector(rows);
  const note=document.createElement("p");note.className="nx-note";note.textContent="До 12 работ. Не публикуются и не синхронизируются.";
  const list=document.createElement("div");list.className="au-photo-worklist";
  for(const record of rows.reverse()){
   if(visibility==="public"||(modelFilter!=="all"&&record.model!==modelFilter))continue;
   if(!(record.blob instanceof Blob)||!ext[record.blob.type]||!Object.hasOwn(models,record.model))continue;
   const kind=category[record.model];if(!kind||(filter!=="all"&&filter!==kind))continue;
   if(folder==="trash"?record.trashed!==true:record.trashed===true)continue;
   if(folder==="uncategorized"&&record.folder)continue;
   if(folder.startsWith("group:")&&record.folder!==folder.slice(6))continue;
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
  box.replaceChildren(heading,controls,note,list);
 }catch{
  if(mine===epoch){const p=document.createElement("p");p.className="nx-note";p.textContent="Хранилище недоступно. После генерации скачай файл сразу.";box.replaceChildren(p);}
 }
}
window.MonteirLocalPhotos=Object.freeze({save});
window.addEventListener("nexus:route",()=>void render());
window.addEventListener("monteir:aurora-ready",()=>void render());
document.querySelectorAll("[data-mx-history]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.mxHistory;void render();}));
})();
