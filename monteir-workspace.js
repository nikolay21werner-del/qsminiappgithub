(()=>{
"use strict";
const tg=window.Telegram?.WebApp;
const uid=tg?.initDataUnsafe?.user?.id;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const q=(sel)=>document.querySelector(sel);
const icon=(name)=>{const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("class","nx-icon");svg.setAttribute("aria-hidden","true");const u=document.createElementNS(svg.namespaceURI,"use");u.setAttribute("href",name);svg.append(u);return svg};
const click=(text,handler,cls="nx-shortcut")=>{const b=el("button",cls,text);b.type="button";b.addEventListener("click",handler);return b};
const navigate=(route)=>window.NexusUI.screen(route);
const modeLabels={
 image:["Изображение","Выбор FLUX, формат и запрос","#i-star","photo"],
 "studio-video":["Видео из фото","Движение камеры · без отправки фото","#i-play","video"],
 voice:["Озвучка","Голоса на устройстве","#i-wave","voice"],
 "studio-beats":["Музыка","Биты и лупы · WAV","#i-wave","music"],
 tools:["Инструменты","Код, ассистенты и другие режимы","#i-cube","tools"],
 "studio-card":["Карта персонажа","Анфас, профиль и полный рост","#i-user","card"],
 reels:["ИИ-видео","Мастерская Reels · доступность внутри","#i-play","reels"],
 music:["ИИ-музыка","Модель и статус подключения внутри","#i-wave","genmusic"],
 collage:["Коллаж","Собрать фото на устройстве","#i-layers","collage"],
 creations:["Мои работы","Скачать и удалить личные результаты","#i-case","works"],
};
const recentKey="monteir-opened-modes-"+uid;
let recent=[];
function paintHub(){
 const create=q("#view-create"), panel=el("div","au-workspace");
 const search=el("input","nx-input");search.type="search";search.placeholder="Фото, музыка, карта персонажа…";search.maxLength=60;
 const label=el("label","au-workspace-search","Что хочешь создать?");label.append(search);
 const list=el("div","au-workspace-grid"), note=el("p","au-local-note");
 const recentBox=el("div","au-local-actions");
 const recentTitle=el("h3","","Недавно открытые");
 const works=click("Мои работы →",()=>navigate("creations"));works.classList.add("nx-studio-action");
 const shortcut=(route)=>{const [title,detail,mark,art]=modeLabels[route];
  const b=click("",()=>navigate(route),"au-workspace-tile");b.dataset.art=art;
  b.append(icon(mark),el("strong","",title),el("small","",detail));return b;};
 function render(){
  const query=search.value.trim().toLocaleLowerCase("ru");
  const matches=Object.keys(modeLabels).filter(k=>modeLabels[k].slice(0,2).join(" ").toLocaleLowerCase("ru").includes(query));
  list.replaceChildren(...matches.map(shortcut));
  note.textContent=matches.length?"Локальные инструменты не списывают средства. У ИИ-режимов свой статус доступности.":"Не нашли подходящий раздел.";
  recentBox.replaceChildren(...recent.map(r=>click(modeLabels[r][0],()=>navigate(r))));
  recentTitle.hidden=recentBox.hidden=!recent.length;
 }
 search.addEventListener("input",render);
 window.addEventListener("nexus:route",e=>{
  if(Object.hasOwn(modeLabels,e.detail)){
   recent=[e.detail,...recent.filter(x=>x!==e.detail)].slice(0,4);
   try{localStorage.setItem(recentKey,JSON.stringify(recent));}catch{}
  }
  if(e.detail==="create")render();
 });
 panel.append(label,list,note,recentTitle,recentBox,works);create.append(panel);render();
}
function localShell(info,host,actionName){
 const shell=el("section","nx-media-panel au-local-shell"), heading=el("div","au-local-fields"),
 note=el("p","au-local-note",info), status=el("p","au-local-note"), result=el("div","au-local-result");
 status.setAttribute("role","status");result.setAttribute("aria-live","polite");
 const controls=el("div","au-local-actions");
 let run=()=>{};
 const go=click(actionName,()=>void run(go),"nx-studio-action");
 controls.append(go,click("В студию",()=>navigate("create")));
 shell.append(note,heading,controls,status,result);host.replaceChildren(shell);
 return {heading,controls,go,status,result,set(fn){run=fn;}};
}
function field(host,label,input){
 const wrap=el("label","",label);wrap.append(input);host.append(wrap);return input;
}
function select(host,label,options){
 const input=el("select","nx-input");for(const [v,t] of options){const o=el("option","",t);o.value=v;input.append(o);}
 return field(host,label,input);
}
function pickPhoto(host,title){const input=el("input","nx-input");input.type="file";input.accept="image/png,image/jpeg,image/webp";return field(host,title,input);}
async function bitmap(file){
 if(!file||!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8*1024*1024)throw Error("Выбери JPG, PNG или WebP до 8 МБ.");
 const url=URL.createObjectURL(file), image=new Image();image.src=url;
 try{await image.decode();if(image.naturalWidth*image.naturalHeight>32000000)throw Error("Снимок слишком большой. Уменьши его и попробуй снова.");return image;}
 catch(e){if(e instanceof DOMException)throw Error("Не удалось открыть снимок.");throw e;}
 finally{URL.revokeObjectURL(url);}
}
function cover(ctx,img,x,y,w,h,zoom=1){
 const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)*zoom;
 const a=w/scale,b=h/scale; ctx.drawImage(img,(img.naturalWidth-a)/2,(img.naturalHeight-b)/2,a,b,x,y,w,h);
}
const resultUrls=new WeakMap();
function clear(host){
 const old=resultUrls.get(host);if(old){URL.revokeObjectURL(old);resultUrls.delete(host);}host.replaceChildren();
}
async function addResult(form,blob,name,model,kind){
 clear(form.result);const url=URL.createObjectURL(blob);resultUrls.set(form.result,url);
 const media=el(kind);media.src=url;
 if(kind==="img")media.alt="Работа MONTEIR";else{media.controls=true;media.preload="metadata";media.playsInline=true;}
 const link=el("a","nx-shortcut","Скачать файл");link.href=url;link.download=name;
 form.result.append(media,link,click("Мои работы",()=>navigate("creations")));
 const saved=await window.MonteirLocalPhotos?.save(blob,model);
 form.status.textContent=saved?"Готово. Файл добавлен в «Мои работы».":"Готово. Скачай файл: сохранить его в приложении не удалось.";
}
function character(){
 const host=q('[data-au-local="studio-card"]'), f=localShell("Собери три своих ракурса в один JPG. Фото не отправляются на сервер, черты внешности не меняются.",host,"Собрать карту");
 const labels=["Анфас","В профиль","В полный рост"], inputs=labels.map(t=>pickPhoto(f.heading,t));
 f.set(async go=>{
  go.disabled=true;f.status.textContent="Собираем карту…";clear(f.result);
  try{
   const pics=await Promise.all(inputs.map(i=>bitmap(i.files[0])));
   const canvas=el("canvas"), c=canvas.getContext("2d");canvas.width=1080;canvas.height=538;
   c.fillStyle="#0a1730";c.fillRect(0,0,1080,538);c.fillStyle="#b3f4ff";c.font="bold 24px sans-serif";c.fillText("MONTEIR AI   •   КАРТА ПЕРСОНАЖА",30,39);
   for(let i=0;i<3;i++){const x=28+i*347,pic=pics[i];const scale=Math.min(328/pic.naturalWidth,402/pic.naturalHeight);
    c.fillStyle="#122647";c.fillRect(x,62,328,402);
    c.drawImage(pic,x+(328-pic.naturalWidth*scale)/2,62+(402-pic.naturalHeight*scale)/2,pic.naturalWidth*scale,pic.naturalHeight*scale);
    c.fillStyle="#eaf7ff";c.font="20px sans-serif";c.fillText(labels[i],x+12,498);}
   const out=await new Promise(r=>canvas.toBlob(r,"image/jpeg",.88));if(!out)throw Error("Экспорт JPG недоступен.");
   await addResult(f,out,"MONTEIR-карта.jpg","portrait","img");
  }catch(e){f.status.textContent=e.message;}finally{go.disabled=false;}
 });
}
function trackWav(bpm,bars,style){
 const rate=24000, beat=60/bpm, samples=Math.round(rate*beat*bars*4), buf=new ArrayBuffer(44+samples*2), dv=new DataView(buf);
 const text=(x,s)=>[...s].forEach((ch,i)=>dv.setUint8(x+i,ch.charCodeAt(0)));
 text(0,"RIFF");dv.setUint32(4,36+samples*2,true);text(8,"WAVE");text(12,"fmt ");dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,rate,true);dv.setUint32(28,rate*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);text(36,"data");dv.setUint32(40,samples*2,true);
 let seed=12345678, previous=0;
 const notes=style==="house"?[41,41,44,41,39,39,43,38]:style==="hop"?[36,36,39,36,34,34,38,34]:[43,46,48,46,38,43,48,46];
 for(let i=0;i<samples;i++){
  const t=i/rate,k=Math.floor(t/beat), b=t-k*beat, half=t%(beat/2), six=t%(beat/4);
  seed=(Math.imul(seed,1664525)+1013904223)|0;const white=seed/2147483648, bright=(white-previous)*.5;previous=white;
  const kick=Math.sin(Math.PI*2*(48*b+5.1*(1-Math.exp(-b*35))))*Math.exp(-b*22)*(style==="hop"&&k%4===3?.18:.61);
  const hats=bright*Math.exp(-half*(style==="house"?64:83))*(k%2?.09:.055);
  const clap=k%2?(white*.72+Math.sin(b*1100)*.20)*Math.exp(-b*33)*.15:0;
  const n=notes[Math.floor(t/(beat/2))%notes.length], hz=440*Math.pow(2,(n-69)/12);
  const bass=(Math.sin(2*Math.PI*hz*half)+.22*Math.sin(4*Math.PI*hz*half))*Math.exp(-half*10)*(1-Math.exp(-half*85))*(style==="house"?.32:.21);
  const blip=Math.sin(6*Math.PI*hz*six)*Math.exp(-six*36)*(1-Math.exp(-six*100))*(style==="ambient"?.105:.045);
  const fade=Math.min(1,t/.01,(samples-i)/(rate*.05));
  dv.setInt16(44+i*2,Math.round(Math.tanh((kick+hats+clap+bass+blip)*1.3)*fade*30500),true);
 }
 return new Blob([buf],{type:"audio/wav"});
}
function beats(){
 const f=localShell("Небольшой инструментальный луп без вокала и запросов к ИИ. Сохраняется в WAV.",q('[data-au-local="studio-beats"]'),"Собрать бит");
 const style=select(f.heading,"Стиль",[["house","G House · глубокий бас"],["hop","Хип-хоп · медленный грув"],["ambient","Спокойный электронный"]]);
 const tempo=select(f.heading,"Темп",[["124","124 BPM"],["75","75 BPM"],["95","95 BPM"],["135","135 BPM"]]);
 const bars=select(f.heading,"Длина",[["4","4 такта"],["8","8 тактов"]]);
 style.addEventListener("change",()=>{tempo.value=({house:"124",hop:"75",ambient:"95"})[style.value]});
 f.set(async go=>{
  go.disabled=true;f.status.textContent="Собираем дорожку…";
  try{await addResult(f,trackWav(Number(tempo.value),Number(bars.value),style.value),"MONTEIR-beat.wav","beat","audio");}
  catch{f.status.textContent="Не удалось собрать дорожку.";}finally{go.disabled=false;}
 });
}
function voice(){
 const view=q("#view-voice");
 const host=el("div","au-system-voice");view.querySelector(".nx-subhead")?.after(host);
 const f=localShell("Озвучивает системным голосом на этом устройстве. Это прослушивание, не экспорт аудиофайла.",host,"Озвучить");
 const synth=window.speechSynthesis;
 const input=el("textarea","nx-input");input.rows=4;input.maxLength=1200;input.placeholder="Введите текст для озвучки";
 field(f.heading,"Текст",input);
 const count=el("small","au-count","0 / 1200");f.heading.append(count);
 input.addEventListener("input",()=>count.textContent=input.value.length+" / 1200");
 const voices=select(f.heading,"Голос устройства",[]), speed=select(f.heading,"Скорость",[["1","Обычная"],[".82","Медленнее"],["1.15","Быстрее"]]);
 let list=[];
 function populate(){
  const previous=voices.value;
  list=(synth?.getVoices()||[]).filter(v=>v.localService===true).sort((a,b)=>Number(b.lang.startsWith("ru"))-Number(a.lang.startsWith("ru"))).slice(0,40);
  voices.replaceChildren(...list.map((v,i)=>{const item=el("option","",v.name+" · "+v.lang);item.value=String(i);return item;}));
  if(!list.length){const none=el("option","","Нет доступных голосов");none.disabled=true;voices.append(none);}
  else if(previous&&list[Number(previous)])voices.value=previous;
  f.go.disabled=!list.length;preview.disabled=!list.length;
  if(!list.length)f.status.textContent="На этом устройстве системные голоса для Mini App недоступны.";
  else f.status.textContent="";
 }
 function speak(value){
  if(!list.length)return;
  const text=value.trim();if(!text){f.status.textContent="Введи текст для озвучки.";input.focus();return;}
  synth.cancel();const v=list[Number(voices.value)];
  const u=new SpeechSynthesisUtterance(text);u.voice=v;u.lang=v.lang;u.rate=Number(speed.value);u.onstart=()=>f.status.textContent="Озвучиваем…";
  u.onend=()=>f.status.textContent="Готово.";u.onerror=e=>{if(!["canceled","interrupted"].includes(e.error))f.status.textContent="Не удалось воспроизвести системный голос.";};
  synth.speak(u);
 }
 const preview=click("Прослушать образец",()=>{const v=list[Number(voices.value)];if(v)speak(v.lang.startsWith("ru")?"Привет! Это пример голоса MONTEIR.":"Hello! This is a sample from MONTEIR.");});
 f.controls.prepend(preview,click("Остановить",()=>{synth?.cancel();f.status.textContent="Остановлено."}));
 f.set(()=>speak(input.value));synth?.addEventListener?.("voiceschanged",populate);populate();
 window.addEventListener("nexus:route",e=>{if(e.detail!=="voice")synth?.cancel();});
}
function motion(){
 const f=localShell("Движение камеры по твоему фото, а не ИИ-анимация лица. Файл формируется здесь, без загрузки на сервер.",q('[data-au-local="studio-video"]'),"Собрать видео");
 const photo=pickPhoto(f.heading,"Исходное фото");
 const ratio=select(f.heading,"Формат",[["vertical","9:16 · вертикальный"],["horizontal","16:9 · широкий"],["square","1:1 · квадрат"]]);
 const duration=select(f.heading,"Длительность",[["3","3 секунды"],["5","5 секунд"]]);
 const direction=select(f.heading,"Камера",[["in","Приближение"],["out","Отдаление"]]);
 const canvas=el("canvas"),ctx=canvas.getContext("2d");
 const formats=["video/mp4","video/webm;codecs=vp8","video/webm"];
 const mime=formats.find(v=>typeof MediaRecorder==="function"&&MediaRecorder.isTypeSupported(v));
 if(!ctx||!mime||typeof canvas.captureStream!=="function"){f.go.disabled=true;f.status.textContent="Этот браузер не умеет экспортировать видео. Фото можно использовать в других инструментах.";return;}
 let cancel=null;
 window.addEventListener("nexus:route",e=>{if(e.detail!=="studio-video")cancel?.();});
 f.set(async go=>{
  go.disabled=true;f.status.textContent="Открываем фото…";clear(f.result);
  let stream,rec,timer,frame;
  try{
   const img=await bitmap(photo.files[0]);if(q("#view-studio-video").hidden)return;
   [canvas.width,canvas.height]=({vertical:[360,640],horizontal:[640,360],square:[480,480]})[ratio.value];
   const seconds=Number(duration.value), out=direction.value==="out";
   const draw=(percent)=>cover(ctx,img,0,0,canvas.width,canvas.height,1+(out?1-percent:percent)*.13);
   draw(0);stream=canvas.captureStream(24);
   const finished=new Promise((resolve,reject)=>{
    const chunks=[];let stopped=false;
    const type=mime.startsWith("video/mp4")?"video/mp4":"video/webm";
    rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:900000});
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    rec.onstop=()=>stopped?reject(Error("Сборка остановлена.")):chunks.length?resolve(new Blob(chunks,{type})):reject(Error("Браузер не вернул видео."));
    rec.onerror=()=>reject(Error("Не удалось записать видео."));
    cancel=()=>{stopped=true;if(rec.state!=="inactive")rec.stop();};
    rec.start(300);
    const started=performance.now();
    const update=ts=>{
     if(rec.state==="inactive")return;
     const progress=Math.min(1,Math.max(0,(ts-started)/(seconds*1000)));
     draw(progress);f.status.textContent="Собираем видео… "+Math.floor(progress*100)+"%";
     if(progress<1)frame=requestAnimationFrame(update);
    };
    frame=requestAnimationFrame(update);
    timer=setTimeout(()=>{if(rec.state!=="inactive")rec.stop();},seconds*1000+100);
   });
   const blob=await finished;if(!q("#view-studio-video").hidden)await addResult(f,blob,"MONTEIR-motion."+(blob.type==="video/mp4"?"mp4":"webm"),"motion","video");
  }catch(e){f.status.textContent=e.message;}finally{
   clearTimeout(timer);if(frame)cancelAnimationFrame(frame);cancel=null;
   if(rec&&rec.state!=="inactive")rec.stop();
   stream?.getTracks().forEach(track=>track.stop());go.disabled=false;
  }
 });
}
function mount(){
 if(!document.body.classList.contains("monteir-aurora")||!tg?.initData||!Number.isSafeInteger(uid)||uid<1)return;
 try{const x=JSON.parse(localStorage.getItem(recentKey)||"[]");if(Array.isArray(x))recent=[...new Set(x.filter(k=>Object.hasOwn(modeLabels,k)))].slice(0,4);}catch{}
 paintHub();character();beats();voice();motion();
 const tools=q("#view-tools .nx-subhead");
 if(tools){const shortcut=el("div","au-local-actions");shortcut.append(click("Карта персонажа",()=>navigate("studio-card")),click("Видео из фото",()=>navigate("studio-video")));tools.after(shortcut);}
}
for(const host of document.querySelectorAll("[data-au-local]")){
 const notice=el("p","au-local-lock","Этот режим доступен в личной студии MONTEIR.");
 host.append(notice,click("На главную",()=>navigate("studio")));
}
window.addEventListener("monteir:aurora-ready",mount,{once:true});
})();
