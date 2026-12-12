
(function(){
"use strict";
const tg=window.Telegram&&window.Telegram.WebApp;
if(tg){
 const shell=document.body.classList.contains("monteir-ice")?"#06152d":"#081710";
 for(const [method,args] of [["ready",[]],["expand",[]],["setHeaderColor",[shell]],["setBackgroundColor",[shell]],["setBottomBarColor",[shell]]]){
  try{tg[method]?.(...args);}catch(_){}
 }
}
const $=id=>document.getElementById(id);
const log=$("log"),prompt=$("prompt"),status=$("status");
let mode="assistant",messages=[],sending=false;const sendButton=$("send"),memoryFeedback=$("nx-memory-feedback");
const memory=$("memory"),speak=$("speak"),memoryInput=$("memory-note");
try{memory.checked=localStorage.getItem("qn-memory-enabled")==="true";speak.checked=localStorage.getItem("qn-speak")==="true";memoryInput.value=localStorage.getItem("qn-memory-note")||"";}catch(e){}
$("save-memory").addEventListener("click",()=>{try{if(!memory.checked){memoryFeedback.textContent="Сначала включите локальную память.";return;}localStorage.setItem("qn-memory-note",memoryInput.value.trim().slice(0,1200));memoryFeedback.textContent="Заметка сохранена на этом устройстве.";}catch(e){memoryFeedback.textContent="Не удалось сохранить заметку.";}});
memory.addEventListener("change",()=>{try{localStorage.setItem("qn-memory-enabled",String(memory.checked));if(!memory.checked)localStorage.removeItem("qn-memory-note");}catch(e){}});
speak.addEventListener("change",()=>{try{localStorage.setItem("qn-speak",String(speak.checked));}catch(e){}});
function bubble(text,who){
 const el=document.createElement("div");el.className="bubble "+who;
 const source=String(text);const fence=/```([^\n]*)\n([\s\S]*?)```/g;
 if(who!=="ai"||!source.includes("```"))el.textContent=source;
 else{
  let cursor=0;
  for(const match of source.matchAll(fence)){
   if(match.index>cursor)el.append(document.createTextNode(source.slice(cursor,match.index)));
   const block=document.createElement("div");block.className="nx-code-block";
   const pre=document.createElement("pre"), code=document.createElement("code");
   code.textContent=match[2];pre.append(code);
   const b=document.createElement("button");b.type="button";b.className="nx-shortcut";b.textContent="Скопировать код";
   b.addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(code.textContent);b.textContent="Код скопирован";}
    catch(_){const selection=window.getSelection();const range=document.createRange();range.selectNodeContents(code);selection?.removeAllRanges();selection?.addRange(range);b.textContent="Код выделен";}
   });
   block.append(pre,b);el.append(block);cursor=match.index+match[0].length;
  }
  if(cursor<source.length)el.append(document.createTextNode(source.slice(cursor)));
 }
 log.appendChild(el);log.scrollTop=log.scrollHeight;
}
function setMode(next){mode=next;document.querySelectorAll(".mode").forEach(b=>b.classList.toggle("active",b.dataset.mode===next));$("chat-title").textContent=next==="agent"?"Режим планирования":"MONTEIR AI";}
window.addEventListener("nexus:chat-mode",e=>setMode(e.detail==="agent"?"agent":"assistant"));
const serviceStatus=$("service-status");
fetch("/api/monteir/health",{headers:{"Accept":"application/json"}}).then(r=>r.json()).then(data=>{
 const ready=Boolean(data.capabilities&&data.capabilities.chat);
 const notice=$("chat-provider-notice");
 if(notice&&ready)notice.textContent=data.provider==="timeweb"
  ?"Текст чата обрабатывает Timeweb AI Gateway. До 2 коротких запросов в сутки на человека, общий лимит на всех. Не отправляй пароли или личные данные."
  :"Текст чата обрабатывает OpenRouter. Не отправляй пароли или личные данные.";
 if(data.provider==="timeweb")prompt.maxLength=800;
 if(!tg?.initData){serviceStatus.textContent="● ЧАТ В TELEGRAM";serviceStatus.title="Откройте Mini App через @MONTEIR_AI_BOT.";return;}
 serviceStatus.textContent=ready?"● ЧАТ ГОТОВ":"● НУЖНА НАСТРОЙКА";
 
 serviceStatus.title=ready?"Сервер чата настроен.":"Сервер чата ещё нужно настроить.";
}).catch(()=>{serviceStatus.textContent="● НЕТ СОЕДИНЕНИЯ";serviceStatus.title="Сервер чата недоступен.";});

document.querySelectorAll(".mode").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.mode)));

// Load the server-owned catalogue and render honest capability states.
const toolIcons={"nexus-chat":"✦","nexus-writer":"✎","nexus-translator":"文","research":"⌕","image-studio":"▧","video-studio":"▶","voice-input":"⌁","voice-output":"♫","audio-studio":"◖","code-assistant":"</>","document-reader":"▤","memory":"◉","agent-runner":"◇","automation":"⟳","integrations":"⌘"};
let allTools=[],activeFilter="all",selectedTool=null;
const grid=$("module-grid"),search=$("tool-search"),detail=$("module-detail");
function stateLabel(s){return s==="available"?"AVAILABLE":s==="preview"?"PREVIEW":s==="disabled"?"DISABLED":"PLANNED";}
function renderTools(){
 const q=(search.value||"").toLowerCase().trim();
 const items=allTools.filter(t=>(activeFilter==="all"||t.category===activeFilter)&&(!q||(t.name+" "+t.description+" "+t.category).toLowerCase().includes(q)));
 grid.innerHTML="";
 items.forEach(t=>{
  const b=document.createElement("button");b.type="button";b.className="module";b.dataset.tool=t.id;
  const head=document.createElement("span");head.className="module-head";
  const ico=document.createElement("span");ico.className="module-icon";ico.textContent=toolIcons[t.id]||"✧";
  const st=document.createElement("span");st.className="module-state "+t.status;st.textContent=stateLabel(t.status);
  head.append(ico,st);
  const name=document.createElement("b");name.textContent=t.name;
  const desc=document.createElement("small");desc.textContent=t.description;
  b.append(head,name,desc);b.addEventListener("click",()=>showTool(t));grid.appendChild(b);
 });
 $("tool-count").textContent=items.length+" MODULES · "+allTools.filter(t=>t.status==="available").length+" READY";
 if(!items.length){const empty=document.createElement("p");empty.className="catalog-note";empty.textContent="No modules match this search.";grid.appendChild(empty);}
}
function showTool(t){
 selectedTool=t;$("detail-title").textContent=t.name+" · "+stateLabel(t.status);$("detail-description").textContent=t.description+(t.status==="available"?" This capability is connected to the current assistant provider.":t.status==="preview"?" This feature is available with device/browser limitations.":" This integration is not connected yet.");
 $("detail-action").textContent=t.status==="available"?"OPEN IN NEXUS CHAT":"ASK NEXUS ABOUT THIS MODULE";
 detail.classList.add("open");
}
$("detail-action").addEventListener("click",()=>{
 if(!selectedTool)return;
 setMode("assistant");
 prompt.value=selectedTool.status==="available"?
  (selectedTool.id==="nexus-writer"?"Help me write: ":selectedTool.id==="nexus-translator"?"Translate this text: ":""):
  "Help me plan the integration of "+selectedTool.name+" into MONTEIR AI. Explain the required API, cost considerations and implementation steps.";
 window.dispatchEvent(new Event("nexus:open-chat"));prompt.focus();detail.classList.remove("open");
});
$("tool-filters").querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{
 activeFilter=b.dataset.filter;$("tool-filters").querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));renderTools();
}));
search.addEventListener("input",renderTools);
fetch("/api/ai/tools",{headers:{"Accept":"application/json"}}).then(r=>{if(!r.ok)throw new Error("catalog unavailable");return r.json();}).then(data=>{
 if(!Array.isArray(data.tools))throw new Error("invalid catalogue");
 allTools=data.tools;renderTools();
}).catch(()=>{
 allTools=[
  {id:"nexus-chat",name:"MONTEIR Chat",category:"assistant",status:"available",description:"Core assistant and reasoning."},
  {id:"nexus-writer",name:"AI Writer",category:"content",status:"available",description:"Writing and content generation."},
  {id:"nexus-translator",name:"AI Translator",category:"language",status:"available",description:"Multilingual translation."},
  {id:"voice-input",name:"Voice Input",category:"voice",status:"preview",description:"Browser speech recognition."},
  {id:"voice-output",name:"Voice Output",category:"voice",status:"preview",description:"Device speech synthesis."}
 ];renderTools();$("tool-count").textContent="LOCAL FALLBACK · "+allTools.length+" MODULES";
});

function memoryNote(){try{return memory.checked?localStorage.getItem("qn-memory-note")||"":"";}catch(e){return "";}}
async function send(){
 const text=prompt.value.trim();if(!text||sending)return;
 if(!tg?.initData){status.textContent="Откройте Mini App через @MONTEIR_AI_BOT, чтобы отправить сообщение.";return;}
 sending=true;sendButton.disabled=true;document.querySelector(".nx-suggestions").hidden=true;
 prompt.value="";bubble(text,"user");status.textContent="MONTEIR отвечает…";
 try{
  const res=await fetch("/api/monteir/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:text,mode:mode,role:document.getElementById("nf-chat-role")?.value||"assistant",messages:messages.slice(-8),initData:tg&&tg.initData?tg.initData:""})});
  const data=await res.json().catch(()=>({}));
  if(!res.ok){
   const chatErrors=new Map([
    ["invalid_prompt","Введите сообщение до 800 символов."],
    ["timeweb_shared_limit","Общий дневной лимит чата исчерпан. Попробуйте завтра."],
    ["timeweb_budget","Лимит Timeweb исчерпан или сервис временно ограничил запросы. Попробуйте позже."],
    ["timeweb_busy","Чат отвечает другому человеку. Попробуйте через несколько секунд."],
    ["timeweb_unavailable","Timeweb не смог обработать запрос."],
    ["timeweb_timeout","Timeweb не ответил вовремя."],
    ["provider_bad_request","OpenRouter отклонил параметры запроса."],
    ["provider_key_rejected","OpenRouter не принял ключ. Проверьте его статус в API Keys."],
    ["provider_credit_rejected","OpenRouter отклонил запрос из-за баланса или лимита ключа. Не пополняйте баланс для теста."],
    ["provider_access_denied","OpenRouter отказал в доступе."],
    ["provider_route_unavailable","OpenRouter не нашёл доступный маршрут для бесплатного чата."],
    ["provider_timeout","OpenRouter не ответил вовремя."],
    ["provider_connection","Сервер MONTEIR не смог соединиться с OpenRouter."],
    ["provider_limit","OpenRouter ограничил частоту бесплатных запросов."],
    ["provider_unavailable","OpenRouter не смог обработать запрос."],
    ["invalid_provider_reply","Сервер получил неожиданный ответ от OpenRouter."],
    ["empty_reply","Модель вернула пустой ответ."],
    ["daily_limit","Исчерпан дневной лимит бесплатного чата."],
    ["minute_limit","Слишком много сообщений. Подождите минуту."]
   ]);
   const providerCode=Number.isInteger(data.provider_status)&&data.provider_status>=400&&data.provider_status<=599?" ("+data.provider_status+")":"";
   throw new Error(chatErrors.has(data.error)?chatErrors.get(data.error)+providerCode:res.status===401?"Закройте Mini App и откройте его заново из бота.":res.status===503?"Сервер ИИ пока не настроен.":"Чат не ответил (HTTP "+res.status+").");
  }
  const answer=String(data.reply||"").trim();if(!answer)throw new Error("Empty response. Please try again.");
  bubble(answer,"ai");messages.push({role:"user",content:text},{role:"assistant",content:answer});
  if(speak.checked&&"speechSynthesis"in window){window.speechSynthesis.cancel();window.speechSynthesis.speak(new SpeechSynthesisUtterance(answer));}
  status.textContent="";
 }catch(e){if(!prompt.value)prompt.value=text;status.textContent=e.message||"Ошибка соединения. Попробуйте ещё раз.";}finally{sending=false;sendButton.disabled=false;}
}
$("send").addEventListener("click",send);prompt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}});
let recognition=null,listening=false;
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SpeechRecognition){recognition=new SpeechRecognition();recognition.lang=(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.user&&tg.initDataUnsafe.user.language_code)||"ru-RU";recognition.interimResults=false;recognition.maxAlternatives=1;recognition.onresult=e=>{prompt.value=(prompt.value+" "+e.results[0][0].transcript).trim();};recognition.onerror=()=>{status.textContent="Voice input stopped. You can type or use your device keyboard microphone.";};recognition.onend=()=>{$("mic").classList.remove("listening");listening=false;};}
$("mic").addEventListener("click",()=>{if(!recognition){status.textContent="Используйте микрофон на клавиатуре телефона.";return;}if(listening){recognition.stop();return;}try{recognition.start();listening=true;$("mic").classList.add("listening");status.textContent="Слушаю…";}catch(e){status.textContent="Voice input is not available right now."; }});
})();

(()=>{
"use strict";
const views=[...document.querySelectorAll("[data-view]")], nav=document.querySelector(".nx-tabbar"), t=window.Telegram?.WebApp, prompt=document.getElementById("prompt"), checks=[...document.querySelectorAll(".nx-switch")];
const names=new Set(views.map(v=>v.dataset.view));
const aliases={"nexus-chat":"chat","nexus-tools":"tools","nexus-memory":"settings","home":"studio"};
function getRoute(){
 const p=new URL(location.href), q=p.searchParams.get("screen"), h=p.hash.slice(1);
 const id=aliases[q]||q||aliases[h]||h;
 return names.has(id)?id:"studio";
}
function draw(focus){
 const id=getRoute(), view=views.find(v=>v.dataset.view===id);
 for(const v of views)v.hidden=v!==view;
 nav.querySelectorAll("[data-go]").forEach(b=>b.dataset.go===id?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
 window.dispatchEvent(new CustomEvent("nexus:route",{detail:id}));
 if(t?.BackButton){try{id==="studio"?t.BackButton.hide():t.BackButton.show()}catch{}}
 window.scrollTo(0,0);
 if(focus)view.querySelector("h1,h2")?.focus({preventScroll:true});
}
function screen(id,{focus=true}={}){
 if(!names.has(id))return;
 if(getRoute()!==id){
  const u=new URL(location.href);u.searchParams.set("screen",id);
  history.pushState({nexusView:true},"",u);
 }
 draw(focus);
}
function back(){
 if(getRoute()==="studio")return;
 if(history.state?.nexusView){history.back();return;}
 const u=new URL(location.href);u.searchParams.set("screen","studio");history.replaceState(null,"",u);draw(true);
}
function openChat(text, mode="assistant"){
 screen("chat",{focus:false});
 window.dispatchEvent(new CustomEvent("nexus:chat-mode",{detail:mode}));
 if(typeof text==="string")prompt.value=text;
 prompt.focus({preventScroll:true});
}
document.addEventListener("click",e=>{
 const go=e.target.closest("[data-go]"), preset=e.target.closest("[data-prompt]");
 if(go){screen(go.dataset.go);if(go.dataset.category)document.querySelector(".filter[data-filter="+go.dataset.category+"]")?.click();else if(go.dataset.go==="tools")document.querySelector(".filter[data-filter=all]")?.click();}
 else if(preset)openChat(preset.dataset.prompt);
 else if(e.target.closest("[data-back]"))back();
});
window.addEventListener("popstate",()=>draw(false));window.addEventListener("hashchange",()=>draw(false));
window.addEventListener("nexus:open-chat",()=>screen("chat",{focus:false}));
window.NexusUI=Object.freeze({screen,openChat});
if(t?.BackButton){try{t.BackButton.onClick(back)}catch{}}
function counter(){const el=document.getElementById("nx-agent-count");el.firstChild.nodeValue=checks.filter(i=>i.checked).length+" ";}
checks.forEach(i=>i.addEventListener("change",counter));
document.getElementById("nx-create-agent").addEventListener("click",()=>{
 const picked=checks.filter(i=>i.checked).map(i=>i.value);
 openChat(picked.length?"Помоги спроектировать агента. Учитывай выбранные роли: "+picked.join(", ")+". Сначала уточни цель и ограничения.":"Помоги спроектировать нового агента. Сначала уточни его цель и задачи.","agent");
});
function installMonterPhotoPresets(){
 const form=document.querySelector('form[data-media="image"]');
 const prompt=document.getElementById("nx-image-prompt");
 if(!form||!prompt||form.querySelector("[data-photo-presets]"))return;
 const panel=document.createElement("details");
 panel.setAttribute("data-photo-presets","");
 const title=document.createElement("summary");
 title.className="nx-note";
 title.textContent="Выбрать готовый образ";
 panel.append(title);
 const presets=[
  ["❄️ Иней на окне","Зимний портрет у окна с инеем, серебристый дневной свет, тёмно-зелёный свитер, уютный интерьер, естественная кожа и мягкое боке, вертикальная композиция."],
  ["🌃 Город в снегу","Вечерний портрет на заснеженной улице, золотые фонари отражаются в мокром асфальте, тёмное пальто, лёгкий снег, кадр по пояс, тёплый свет и прохладный фон."],
  ["✨ Золотая студия","Студийный портрет с тонким золотым контровым светом, глубокий изумрудный фон, спокойный взгляд, естественная фактура лица, мягкие тени и немного мерцающего боке."]
 ];
 for(const [name,value] of presets){
  const button=document.createElement("button");
  button.type="button";
  button.className="nx-shortcut";
  button.textContent=name;
  button.addEventListener("click",()=>{
   prompt.value=value;
   prompt.dispatchEvent(new Event("input",{bubbles:true}));
  });
  panel.append(button);
 }
 form.insertBefore(panel,form.firstChild);
}
installMonterPhotoPresets();
function installPhotoReferencePreview(){
 const modes=Array.from(document.querySelectorAll("[data-photo-mode]"));
 const text=document.getElementById("nx-photo-text");
 const reference=document.getElementById("nx-photo-reference");
 const input=document.getElementById("nx-reference-file");
 const image=document.getElementById("nx-reference-preview");
 const remove=document.getElementById("nx-reference-remove");
 const status=document.getElementById("nx-reference-status");
 if(!modes.length||!text||!reference||!input||!image||!remove||!status)return;
 let activeUrl="";
 const reset=()=>{
  if(activeUrl)URL.revokeObjectURL(activeUrl);
  activeUrl="";
  image.removeAttribute("src");
  image.hidden=true;
  remove.hidden=true;
 };
 const showReference=(on)=>{
  text.hidden=on;
  reference.hidden=!on;
  modes.forEach(b=>b.setAttribute("aria-pressed",String((b.dataset.photoMode==="reference")===on)));
 };
 modes.forEach(b=>b.addEventListener("click",()=>showReference(b.dataset.photoMode==="reference")));
 input.addEventListener("change",()=>{
  reset();
  const file=input.files&&input.files[0];
  if(!file){status.textContent="JPG, PNG или WebP до 8 МБ.";return;}
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size<=0||file.size>8*1024*1024){
   input.value="";
   status.textContent="Не получилось открыть файл. Выбери JPG, PNG или WebP до 8 МБ.";
   return;
  }
  activeUrl=URL.createObjectURL(file);
  image.src=activeUrl;
  remove.hidden=false;
  status.textContent="Открываем предпросмотр…";
 });
 image.addEventListener("load",()=>{
  if(!activeUrl)return;
  image.hidden=false;
  status.textContent="Фото готово к предпросмотру. Оно никуда не отправлено.";
 });
 image.addEventListener("error",()=>{
  if(!activeUrl)return;
  reset();
  input.value="";
  status.textContent="Файл не открылся. Выбери другое фото.";
 });
 remove.addEventListener("click",()=>{
  reset();input.value="";status.textContent="Фото убрано.";input.focus();
 });
 window.addEventListener("pagehide",e=>{if(!e.persisted){reset();input.value="";}});
}
installPhotoReferencePreview();

const user=t?.initDataUnsafe?.user;
if(t?.initData&&user){
 document.getElementById("nx-login-state").textContent="Вы открыли Mini App из Telegram.";
 if(user.first_name)document.getElementById("nx-login-name").textContent=String(user.first_name).slice(0,60);
 document.getElementById("nx-login-bot").hidden=true;
 document.getElementById("mo-login-button").hidden=true;
 document.getElementById("mo-profile-name").textContent=String(user.first_name||"Участник Telegram").slice(0,60);
 const ownTelegramId=String(user.id??"");
 document.getElementById("mo-profile-status").textContent=/^[1-9][0-9]{0,15}$/.test(ownTelegramId)
  ? "Твой Telegram ID: "+ownTelegramId
  : "Ты открыл студию через Telegram.";
}else document.getElementById("nx-login-state").textContent="Приложение можно посмотреть без входа. Для чата откройте Mini App через @MONTEIR_AI_BOT.";

counter();draw(false);
const splash=document.getElementById("nx-splash"), meter=document.getElementById("nx-meter"), pct=document.getElementById("nx-loading-number");
function stage(value){meter.value=value;pct.textContent=value+"%";}
stage(60);
const art=new Image();art.src="./assets/monteir-holiday/hero.webp";
const ready=typeof art.decode==="function"?art.decode().catch(()=>{}):Promise.resolve();
Promise.race([ready,new Promise(resolve=>setTimeout(resolve,750))]).then(()=>{
 stage(100);
 setTimeout(()=>{splash.hidden=true;},matchMedia("(prefers-reduced-motion: reduce)").matches?0:140);
});
})();