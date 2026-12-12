(()=>{
"use strict";
const q=(sel)=>document.querySelector(sel);
const el=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
function button(text,action,cls="nx-shortcut"){const b=el("button",cls,text);b.type="button";b.addEventListener("click",action);return b}
function field(host,title,input){const label=el("label","",title);label.append(input);host.append(label);return input}
function file(accept,multiple=false){const n=el("input","nx-input");n.type="file";n.accept=accept;n.multiple=multiple;return n}
function options(choices){const n=el("select","nx-input");for(const [v,t] of choices){const o=el("option","",t);o.value=v;n.append(o)}return n;}
function area(rows,limit,placeholder){const n=el("textarea","nx-input");n.rows=rows;n.maxLength=limit;n.placeholder=placeholder;return n}
function shell(host,hint){
 const box=el("section","nx-media-panel mp-form"),fields=el("div","mp-form-fields"),actions=el("div","au-local-actions"),status=el("p","mp-count");
 status.setAttribute("role","status");box.append(el("p","mp-form-note",hint),fields,actions,status);host.replaceChildren(box);
 return {box,fields,actions,status};
}
const imageTypes="image/png,image/jpeg,image/webp";
function repeatPhoto(){
 const f=shell(q("#mp-repeat-photo"),"Добавь референс сцены и своё фото. Файлы готовятся на устройстве; внешняя модель получит их только при отдельном подтверждении в лаборатории.");
 const link=el("input","nx-input");link.type="url";link.maxLength=1000;link.placeholder="https://pin.it/…";
 field(f.fields,"Ссылка на Pinterest (необязательно)",link);
 const open=button("Открыть Pinterest",()=>{
   try{
    const u=new URL(link.value.trim()), domain=u.hostname.toLowerCase();
    if(u.protocol!=="https:"||u.port||u.username||u.password||!(/^(?:[a-z0-9-]+\.)*pinterest\.com$/.test(domain)||domain==="pin.it"))throw Error();
    const t=window.Telegram.WebApp;
    if(typeof t.openLink==="function")t.openLink(u.href);else window.open(u.href,"_blank","noopener,noreferrer");
    f.status.textContent="Сохрани изображение и загрузи его в поле «Референс сцены».";
   }catch{f.status.textContent="Нужна HTTPS-ссылка с pinterest.com или pin.it."}
 });
 f.fields.append(open);
 const scene=field(f.fields,"Референс сцены",file(imageTypes));
 const self=field(f.fields,"Твои фото (1–2)",file(imageTypes,true));
 const dimensions=el("div","mp-tool-pair");
 const num=(unit,min,max)=>{const a=el("input","nx-input");a.type="number";a.min=min;a.max=max;a.inputMode="numeric";a.placeholder=unit;return a;};
 const h=field(dimensions,"Рост, см",num("Необязательно",80,240)), w=field(dimensions,"Вес, кг",num("Необязательно",25,300));f.fields.append(dimensions);
 const help=el("details"), summary=el("summary","","Какое фото подойдёт?");
 help.append(summary,el("p","mp-form-note","Подойдёт резкое фото одного человека: лицо прямо или чуть повёрнуто, без фильтров, маски и сильных теней."));f.fields.append(help);
 const run=button("Подготовить референсы",async()=>{
  if(scene.files.length!==1||self.files.length<1||self.files.length>2){f.status.textContent="Выбери один референс и одно или два своих фото.";return}
  if(!h.checkValidity()||!w.checkValidity()){f.status.textContent="Проверь рост и вес или оставь эти поля пустыми.";return}
  const files=[scene.files[0],...self.files];
  const prompt=["Первое изображение — референс: повтори композицию, ракурс и освещение. Человек — со второго и следующих фото. Сохрани узнаваемость внешности."];
  if(h.value)prompt.push("Рост: "+h.value+" см.");if(w.value)prompt.push("Вес: "+w.value+" кг.");
  f.status.textContent="Готовим фото…";run.disabled=true;
  try{
   await window.NexusLabDraft.preparePortrait(files,prompt.join(" "));
   window.NexusUI.screen("lab");f.status.textContent="Референсы подготовлены.";
  }catch(e){f.status.textContent=e.message||"Не удалось открыть фото."}finally{run.disabled=false}
 },"nx-studio-action");
 f.actions.append(run,button("Карта персонажа",()=>window.NexusUI.screen("studio-card")));
}
async function imageFrom(file){
 if(!file||!/^image\/(?:png|jpeg|webp)$/.test(file.type)||file.size>8*1024*1024)throw Error("Нужны два фото JPG, PNG или WebP до 8 МБ каждое.");
 const url=URL.createObjectURL(file), img=new Image();
 try{
  img.src=url;await img.decode();
  if(img.naturalWidth*img.naturalHeight>32000000)throw Error("Для каждого фото максимум 32 мегапикселя.");
  return img;
 }finally{URL.revokeObjectURL(url)}
}
const pack=(s)=>s.replace(/\s+/g," ").trim();
function podcast(){
 const f=shell(q("#mp-podcast"),"Локальный ролик с двумя фотографиями и репликами на экране. Можно добавить свою звуковую дорожку. Это не ИИ-анимация лиц.");
 const portraits=el("div","mp-tool-pair");
 const left=field(portraits,"Фото ведущего",file(imageTypes)), right=field(portraits,"Фото гостя",file(imageTypes));f.fields.append(portraits);
 const script=field(f.fields,"Содержание подкаста",area(5,1200,"Ведущий: С чего начнём?\nГость: С первой идеи."));
 const scene=field(f.fields,"Название или тема",area(2,90,"Например: Творческая студия"));
 const pair=el("div","mp-tool-pair");
 const ratio=field(pair,"Соотношение сторон",options([["16:9","16:9 · широкий"],["9:16","9:16 · вертикальный"]]));
 const quality=field(pair,"Размер кадра",options([["360","360p · быстрый"],["720","720p HD"]]));f.fields.append(pair);
 const audio=field(f.fields,"Своя дорожка, MP3 или WAV (до 20 секунд)",file("audio/mpeg,audio/wav,audio/x-wav,.mp3,.wav"));
 const result=el("div","au-local-result mp-podcast-result");f.box.append(result);
 let blobUrl="", active=null;
 const go=button("Собрать видеоподкаст",()=>void record(),"nx-studio-action");
 const stop=button("Отмена",()=>active?.abort());stop.hidden=true;f.actions.append(go,stop);
 function lines(value){
  const arr=value.trim().split(/\r?\n/).filter(v=>v.trim()).map(line=>{
   const m=line.match(/^\s*(ведущий|гость)\s*:\s*(.+)$/iu);
   if(!m)throw Error("Каждую реплику начни с «Ведущий:» или «Гость:».");
   const text=pack(m[2]);if(!text||text.length>90)throw Error("Реплика должна быть не длиннее 90 символов.");
   return [m[1].toLowerCase()==="гость"?1:0,text];
  });
  if(arr.length<2||arr.length>6||new Set(arr.map(x=>x[0])).size!==2)throw Error("Нужны 2–6 реплик, хотя бы по одной от каждого.");
  return arr;
 }
 function cover(ctx,img,x,y,w,h){
  const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight), sw=w/scale, sh=h/scale;
  ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,h);
 }
 function wrap(ctx,value,width){
  const rows=[];let current="";
  for(const word of value.split(" ")){
   if(current&&ctx.measureText(current+" "+word).width>width){rows.push(current);current=word}else current+=(current?" ":"")+word;
  }
  if(current)rows.push(current);return rows;
 }
 async function record(){
  if(active)return;
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){f.status.textContent="Этот браузер не умеет записывать видео. Попробуй открыть Mini App в другом браузере.";return}
  const controller=new AbortController(), {signal}=controller;active=controller;go.disabled=true;stop.hidden=false;
  const settings={title:pack(scene.value)||"MONTEIR / VIDEO PODCAST",vertical:ratio.value==="9:16",quality:Number(quality.value),left:left.files[0],right:right.files[0],audio:audio.files[0]};
  if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl="";result.replaceChildren();
  let context=null,stream=null,source=null, timer=0, frame=0, rec=null;
  try{
   f.status.textContent="Готовим кадры…";
   const dialogue=lines(script.value);
   if(settings.audio){
    if(settings.audio.size>8*1024*1024)throw Error("Дорожка должна весить не больше 8 МБ.");
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error("Звук в этом браузере недоступен.");
    context=new Audio();await context.resume();
   }
   const pictures=await Promise.all([imageFrom(settings.left),imageFrom(settings.right)]);
   let buffer=null;
   if(context){
    buffer=await context.decodeAudioData(await settings.audio.arrayBuffer()).catch(()=>null);
    if(!buffer||buffer.duration<2||buffer.duration>20)throw Error("Нужен MP3 или WAV длительностью от 2 до 20 секунд.");
   }
   signal.throwIfAborted();
   const short=settings.quality,long=Math.round(short*16/9),canvas=el("canvas");
   canvas.width=settings.vertical?short:long;canvas.height=settings.vertical?long:short;
   const ctx=canvas.getContext("2d"),W=canvas.width,H=canvas.height, m=W*.048, font=Math.round(Math.min(W,H)*.052);
   const length=buffer?buffer.duration:dialogue.length*2.35;
   const labels=["ВЕДУЩИЙ","ГОСТЬ"];
   function paint(progress){
    const row=dialogue[Math.min(dialogue.length-1,Math.floor(progress*dialogue.length))],wide=!settings.vertical;
    ctx.fillStyle="#151024";ctx.fillRect(0,0,W,H);ctx.fillStyle="#e9ddff";ctx.font="bold "+Math.round(font*.87)+"px system-ui";ctx.fillText(settings.title,m,H*.08,W-2*m);
    const cardW=wide?(W-3*m)/2:W-2*m,cardH=wide?H*.59:H*.31;
    for(let i=0;i<2;i++){
      const x=wide?m+i*(cardW+m):m,y=H*.12+(wide?0:i*(cardH+m));
      cover(ctx,pictures[i],x,y,cardW,cardH);
      ctx.fillStyle=i===row[0]?"#dfff8f":"#251a38";ctx.fillRect(x,y+cardH-font*1.25,cardW,font*1.25);
      ctx.fillStyle=i===row[0]?"#181526":"#e3d1fa";ctx.font="bold "+Math.round(font*.68)+"px system-ui";ctx.fillText(labels[i],x+font*.42,y+cardH-font*.41);
    }
    ctx.font="bold "+font+"px system-ui";ctx.fillStyle="#fff";const rows=wrap(ctx,row[1],W-2*m);
    for(let i=0;i<Math.min(rows.length,4);i++)ctx.fillText(rows[i],m,H*.79+i*font*1.18,W-2*m);
    ctx.fillStyle="#a58bd3";ctx.fillRect(m,H-8,(W-2*m)*progress,2);
   }
   paint(0);stream=canvas.captureStream(24);
   if(context){const destination=context.createMediaStreamDestination();stream.addTrack(destination.stream.getAudioTracks()[0]);source=context.createBufferSource();source.buffer=buffer;source.connect(destination)}
   const preferred=buffer?["video/mp4","video/webm;codecs=vp8,opus","video/webm"]:["video/mp4","video/webm;codecs=vp8","video/webm"];
   const mime=preferred.find(x=>MediaRecorder.isTypeSupported(x));
   if(!mime)throw Error("Устройство не поддерживает нужный формат видео.");
   rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1300000});
   const output=await new Promise((ok,no)=>{
    const chunks=[], start=performance.now();
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    rec.onstop=()=>ok(new Blob(chunks,{type:rec.mimeType.split(";")[0]}));
    rec.onerror=()=>no(Error("Не удалось записать видеоподкаст."));
    signal.addEventListener("abort",()=>no(Error("Запись отменена.")),{once:true});
    function tick(now){const pos=Math.min(1,(now-start)/(length*1000));paint(pos);if(pos<1&&!signal.aborted)frame=requestAnimationFrame(tick)}
    rec.start(500);source?.start();frame=requestAnimationFrame(tick);
    f.status.textContent="Собираем ролик — "+Math.ceil(length)+" сек. Оставь экран открытым.";
    timer=setTimeout(()=>{if(rec.state==="recording")rec.stop()},length*1000);
   });
   signal.throwIfAborted();
   if(!output.size)throw Error("Получился пустой файл. Попробуй меньший размер.");
   blobUrl=URL.createObjectURL(output);const video=el("video");video.controls=true;video.playsInline=true;video.src=blobUrl;
   const link=el("a","nx-shortcut","Скачать видео");link.href=blobUrl;link.download="MONTEIR-podcast."+(output.type==="video/mp4"?"mp4":"webm");
   result.append(video,link,button("Мои работы",()=>window.NexusUI.screen("creations")));
   const saved=await window.MonteirLocalPhotos?.save(output,"podcast");
   f.status.textContent=saved?"Видео готово и сохранено в «Моих работах».":"Видео готово. Скачай его, чтобы сохранить.";
  }catch(e){f.status.textContent=signal.aborted?"Запись отменена.":e.message||"Не удалось собрать видео."}
  finally{
   clearTimeout(timer);cancelAnimationFrame(frame);
   if(rec?.state==="recording")rec.stop();
   if(source)try{source.stop()}catch{}
   stream?.getTracks().forEach(t=>t.stop());
   if(context&&context.state!=="closed")void context.close().catch(()=>{});
   active=null;go.disabled=false;stop.hidden=true;
  }
 }
 window.addEventListener("nexus:route",e=>{if(e.detail!=="studio-podcast")active?.abort()});
 window.addEventListener("pagehide",()=>{active?.abort();if(blobUrl)URL.revokeObjectURL(blobUrl)});
}
window.addEventListener("monteir:aurora-ready",()=>{if(q("#mp-repeat-photo"))repeatPhoto();if(q("#mp-podcast"))podcast()});
})();
