(function(global){
"use strict";
const labels={terminal:"Терминал",signals:"Сигналы",market:"Рынок",strategies:"Стратегии",portfolio:"Портфель",premium:"Премиум",profile:"Профиль",settings:"Настройки"};
const coinNames={BTC:"Bitcoin",ETH:"Ethereum",SOL:"Solana",BNB:"BNB",XRP:"XRP",DOGE:"Dogecoin",ADA:"Cardano",AVAX:"Avalanche",LINK:"Chainlink",DOT:"Polkadot",LTC:"Litecoin",TON:"Toncoin",NEAR:"NEAR",UNI:"Uniswap",SUI:"Sui",TRX:"TRON",BCH:"Bitcoin Cash",ATOM:"Cosmos"};
const core=Object.keys(coinNames).map(x=>x+"USDT"), tf={"15":"15м","60":"1ч","240":"4ч","D":"1д"};
const doctrines=[
 {title:"Тренд",tag:"01 / НАПРАВЛЕНИЕ",description:"Сравниваем средние цены за 7 и 21 свечу.",detail:"Скользящее среднее сглаживает цену. Если средняя за 7 свечей выше средней за 21, направление недавних цен выше. Это описание истории, а не указание на сделку."},
 {title:"Волатильность",tag:"02 / ДИАПАЗОН",description:"Смотрим, насколько широк диапазон свечей.",detail:"Средний диапазон свечи показывает, насколько менялась цена между максимумом и минимумом. Большой диапазон означает, что цена в этом интервале менялась сильнее."},
 {title:"План риск-контроля",tag:"03 / ПРОВЕРКА",description:"Фиксируем допущения и заранее проверяем сценарии.",detail:"Начните с гипотезы и исторического периода. Заранее отметьте, что её опровергнет. Проверяйте отдельно на другом периоде, учитывая комиссии и проскальзывание. Бумажные расчёты не являются инвестиционной рекомендацией."}
];
const KEY="quant.terminal.v2";
const num=(v,d=2)=>Number.isFinite(v)?new Intl.NumberFormat("ru-RU",{maximumFractionDigits:d}).format(v):"—";
const price=v=>Number.isFinite(v)?num(v,Math.abs(v)<1?6:2)+" USDT":"—";
const pct=v=>Number.isFinite(v)?(v>0?"+":"")+num(v,2)+"%":"—";
const tone=v=>v<0?" negative":v>0?" positive":"";
const asset=s=>s.replace(/USDT$/,"");
const safeSymbol=s=>/^[A-Z0-9]{1,14}USDT$/.test(s);
const el=(tag,cls,str)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(str!==undefined)a.textContent=str;return a;};
const makeButton=(str,cls,fn)=>{const a=el("button",cls,str);a.type="button";a.addEventListener("click",fn);return a;};
function getPrefs(){
 const def={watch:[],positions:[],compact:false,hideBalances:false};
 try{const x=JSON.parse(localStorage.getItem(KEY)||"{}")||{};return {
  watch:Array.isArray(x.watch)?x.watch.filter(s=>typeof s==="string"&&safeSymbol(s)).slice(0,40):[],
  positions:Array.isArray(x.positions)?x.positions.filter(p=>p&&typeof p.id==="string"&&safeSymbol(String(p.symbol))&&typeof p.amount==="number"&&isFinite(p.amount)&&p.amount>0&&typeof p.cost==="number"&&isFinite(p.cost)&&p.cost>0).slice(0,40):[],
  compact:x.compact===true,hideBalances:x.hideBalances===true
 };}catch(_){return def;}
}
let shell=null, tg=null, navigate=()=>{}, route="", prefs=getPrefs(), symbol="BTCUSDT", interval="60", signalTf="240", query="", watchOnly=false, sort="volume", epoch=0, stopRefresh=null;
let tick=null,tickAt=0,tickRequest=null; const candles=new Map(), candleRequests=new Map();
function persist(){try{localStorage.setItem(KEY,JSON.stringify(prefs));return true;}catch(_){return false;}}
function nav(to){navigate(to);}
function selectSym(next){if(!safeSymbol(next))return;symbol=next;if(route==="terminal")show("terminal");else nav("terminal");}
function notice(body,txt,cls=""){body.replaceChildren(el("p","qt-status "+cls,txt));}
function card(...children){const c=el("div","qt-card");c.append(...children);return c;}
function section(txt,kicker){const box=el("div","qt-section-title");box.append(el("h3",null,txt),el("small",null,kicker));return box;}
function source(d){return d&&d._provider==="coinbase"?"Coinbase · спот":d&&d._provider==="kraken"?"Kraken · спот":"Bybit · фьючерсы";}
async function get(path){
 const ac=new AbortController();const timer=setTimeout(()=>ac.abort(),11000);
 try{const r=await fetch(path,{headers:{Accept:"application/json"},signal:ac.signal,credentials:"same-origin",cache:"no-store"});
 if(!r.ok)throw Error("HTTP "+r.status);
 const d=await r.json();if(d.retCode!==0||!Array.isArray(d.result?.list)||!d.result.list.length)throw Error("empty market feed");return d;
 }finally{clearTimeout(timer);}
}
function tickerData(force){
 if(!force&&tick&&Date.now()-tickAt<23000)return Promise.resolve(tick);
 if(tickRequest)return tickRequest;
 tickRequest=get("/api/bybit/tickers").then(d=>{
  const rows=d.result.list.map(x=>({s:String(x.symbol||""),p:x.lastPrice!=null&&x.lastPrice!==""?Number(x.lastPrice):NaN,c:x.price24hPcnt!=null&&x.price24hPcnt!==""?Number(x.price24hPcnt)*100:NaN,v:x.turnover24h!=null&&x.turnover24h!==""?Number(x.turnover24h):NaN,high:x.highPrice24h!=null&&x.highPrice24h!==""?Number(x.highPrice24h):NaN,low:x.lowPrice24h!=null&&x.lowPrice24h!==""?Number(x.lowPrice24h):NaN})).filter(x=>safeSymbol(x.s)&&Number.isFinite(x.p)&&x.p>0);
  if(!rows.length)throw Error("no market prices");tickAt=Date.now();return tick={rows,src:source(d),at:tickAt};
 }).finally(()=>{tickRequest=null;});
 return tickRequest;
}
function kData(s,t,force){
 const k=s+":"+t;const old=candles.get(k);
 if(!force&&old&&Date.now()-old.at<24000)return Promise.resolve(old);
 if(candleRequests.has(k))return candleRequests.get(k);
 const req=get("/api/bybit/kline?symbol="+encodeURIComponent(s)+"&interval="+encodeURIComponent(t)+"&limit=48").then(d=>{
   const rows=d.result.list.map(x=>[Number(x[0]),Number(x[1]),Number(x[2]),Number(x[3]),Number(x[4])]).filter(x=>x.every(Number.isFinite)&&x[0]>0&&x[1]>0&&x[2]>=x[3]&&x[3]>0&&x[4]>0).sort((a,b)=>a[0]-b[0]);
   if(rows.length<2)throw Error("not enough candles");const c={rows,src:source(d),at:Date.now()};candles.set(k,c);if(candles.size>30)candles.delete(candles.keys().next().value);return c;
 }).finally(()=>candleRequests.delete(k)); candleRequests.set(k,req);return req;
}
function dropdown(entries,value,label,fn){
 const s=el("select","qt-input");s.setAttribute("aria-label",label);entries.forEach(([val,str])=>{const o=el("option",null,str);o.value=val;o.selected=value===val;s.append(o);});s.addEventListener("change",()=>fn(s.value));return s;
}
function chips(entries,value,fn,aria){const bar=el("div","qt-chips");bar.setAttribute("role","group");bar.setAttribute("aria-label",aria);for(const [v,t] of entries){const b=makeButton(t,"qt-chip",()=>fn(v));b.setAttribute("aria-pressed",String(v===value));bar.append(b);}return bar;}
function head(title,subtitle,tag,refresh){
 const h=el("header","qt-hero");const topline=el("div","qt-kick");const badge=el("span","qt-kick-tag",tag);topline.append(badge);
 if(refresh)topline.append(makeButton("↻ Обновить","qt-chip qt-refresh",refresh));
 const heading=el("h2",null,title);heading.tabIndex=-1;h.append(topline,heading,el("p",null,subtitle));return h;
}
function topSource(d){const txt=d.src+" · получено "+new Date(d.at).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});return el("p","qt-source",txt);}
function chart(rows){
 const w=336,h=161,left=10,right=326,hi=Math.max(...rows.map(x=>x[2])),lo=Math.min(...rows.map(x=>x[3])),span=hi-lo||hi*.01||1;
 const Y=v=>153-(v-lo)/span*140;
 const G="http://www.w3.org/2000/svg";
 const mk=(n,attrs)=>{const a=document.createElementNS(G,n);for(const k in attrs)a.setAttribute(k,attrs[k]);return a;};
 const svg=mk("svg",{viewBox:"0 0 "+w+" "+h,role:"img","aria-label":"График исторических свечей "+symbol,class:"qt-chart"});
 for(const n of [17,51,85,119,153])svg.append(mk("path",{d:"M10 "+n+" H326",stroke:"#7a5a9e33","stroke-dasharray":"3 5"}));
 const unit=(right-left)/rows.length;
 rows.forEach((v,i)=>{const x=left+(i+.5)*unit,op=Y(v[1]),cl=Y(v[4]),c=cl<=op?"#b582ff":"#f5ad74";svg.append(mk("line",{x1:x,x2:x,y1:Y(v[2]),y2:Y(v[3]),stroke:c,"stroke-width":.9}),mk("rect",{x:x-unit*.26,y:Math.min(cl,op),width:unit*.52,height:Math.max(1,Math.abs(cl-op)),rx:.8,fill:c}));});
 const times=el("div","qt-chart-axis");times.append(el("span",null,new Date(rows[0][0]).toLocaleDateString("ru-RU")),el("span",null,new Date(rows[rows.length-1][0]).toLocaleDateString("ru-RU")));
 const result=el("div");result.append(svg,times);return result;
}
function renderTerminal(target,run){
 const t=el("div","qt-terminal-data"), k=el("div","qt-chart-wrap"), chosen=symbol, chosenTf=interval;let revision=0;
 const watchBtn=makeButton(prefs.watch.includes(symbol)?"★ В избранном":"☆ В избранное","qt-chip",()=>{
   const has=prefs.watch.includes(chosen);
   if(!has&&prefs.watch.length>=40){watchBtn.title="Не больше 40 активов";return;}
   prefs.watch=has?prefs.watch.filter(s=>s!==chosen):[...prefs.watch,chosen];persist();
   watchBtn.textContent=has?"☆ В избранное":"★ В избранном";watchBtn.setAttribute("aria-pressed",String(!has));
 });watchBtn.setAttribute("aria-pressed",String(prefs.watch.includes(chosen)));
 const selector=dropdown([...new Set([chosen,...core,...prefs.watch])].map(s=>[s,asset(s)+" / USDT"]),chosen,"Выбрать актив",selectSym);
 const controls=el("div","qt-pair-controls");controls.append(selector,watchBtn);
 target.append(head("Терминал","Котировки и свечи с указанием источника.","NEXUS / ТЕРМИНАЛ",()=>load(true)),controls,card(t),card(chips(Object.entries(tf),interval,x=>{interval=x;show(route);},"Таймфрейм"),k),makeButton("Открыть рынок →","qt-action",()=>nav("market")));
 notice(t,"Загружаем котировки…");notice(k,"Загружаем свечи…");
 async function load(force){
   const rev=++revision, valid=()=>epoch===run&&rev===revision;
   const one=tickerData(force).then(d=>{
    if(!valid())return;const x=d.rows.find(i=>i.s===chosen);if(!x){notice(t,"Котировка этого актива недоступна у текущего источника.");return;}
    const summary=el("div","qt-quote");summary.append(el("span","qt-coin",asset(chosen).slice(0,1)),el("span",null,asset(chosen)+" / USDT"));
    const v=el("div","qt-quote-row");v.append(el("strong","qt-price",price(x.p)),el("span","qt-change"+tone(x.c),pct(x.c)));
    const detail=el("div","qt-chart-axis");detail.append(el("span",null,"Макс. 24ч: "+num(x.high,6)),el("span",null,"Мин. 24ч: "+num(x.low,6)));
    t.replaceChildren(summary,v,detail,topSource(d));
   }).catch(()=>{if(valid())notice(t,"Котировки недоступны. Попробуй обновить.","qt-warn");});
   const two=kData(chosen,chosenTf,force).then(d=>{if(valid())k.replaceChildren(chart(d.rows),topSource(d));}).catch(()=>{if(valid())notice(k,"Свечи этого актива недоступны.","qt-warn");});
   await Promise.all([one,two]);
 }
 load(false);stopRefresh=setInterval(()=>{if(!document.hidden)load(true);},45000);
}
function renderMarket(target,run){
 const list=el("div","qt-market-list"), summary=el("div","qt-source"), filter=el("div","qt-pair-controls"), search=el("input","qt-input");let d=null,error=false;
 search.type="search";search.placeholder="BTC, ETH, Bitcoin…";search.value=query;search.setAttribute("aria-label","Найти актив");
 const mode=makeButton(watchOnly?"★ Избранное":"☆ Избранное","qt-chip",()=>{watchOnly=!watchOnly;mode.textContent=watchOnly?"★ Избранное":"☆ Избранное";mode.setAttribute("aria-pressed",String(watchOnly));paint();});mode.setAttribute("aria-pressed",String(watchOnly));
 filter.append(search,mode);search.addEventListener("input",()=>{query=search.value;paint();});
 const order=dropdown([["volume","По объёму"],["gain","По росту"],["fall","По падению"]],sort,"Сортировка",v=>{sort=v;paint();});
 target.append(head("Рынок","Найди актив и открой его график.","NEXUS / РЫНОК",()=>load(true)),filter,order,summary,list);
 notice(list,"Загружаем рынок…");
 function paint(){
  if(!d){notice(list,error?"Не удалось загрузить котировки. Попробуй обновить.":"Загружаем рынок…",error?"qt-warn":"");return;}
  summary.replaceChildren(topSource(d));const q=query.trim().toLowerCase();
  const shown=d.rows.filter(x=>(!watchOnly||prefs.watch.includes(x.s))&&(!q||x.s.toLowerCase().includes(q)||(coinNames[asset(x.s)]||"").toLowerCase().includes(q)))
   .sort((a,b)=>sort==="gain"?(b.c||0)-(a.c||0):sort==="fall"?(a.c||0)-(b.c||0):(b.v||0)-(a.v||0)).slice(0,35);
  if(!shown.length){notice(list,watchOnly?"Нет совпадений в избранном. Добавь актив в терминале.":"Активы не найдены.");return;}
  list.replaceChildren(...shown.map(x=>{
    const row=makeButton("","qt-market-row",()=>selectSym(x.s));const left=el("span","qt-row-left");const nm=el("span");nm.append(el("b",null,asset(x.s)+"/USDT"),el("small",null,coinNames[asset(x.s)]||"Открыть график"));
    left.append(el("span","qt-coin",asset(x.s)[0]),nm);const right=el("span","qt-row-right");right.append(el("b",null,price(x.p)),el("small","qt-change"+tone(x.c),pct(x.c)));row.append(left,right);return row;
  }));
 }
 function load(force){tickerData(force).then(next=>{if(epoch!==run)return;d=next;error=false;paint();}).catch(()=>{if(epoch!==run)return;d=null;error=true;summary.replaceChildren();paint();});}
 load(false);stopRefresh=setInterval(()=>{if(!document.hidden)load(true);},45000);
}
function renderSignals(target,run){
 const list=el("div","qt-grid"), picked=signalTf;let revision=0;
 target.append(head("Сигналы","Наблюдения по истории цен, без рекомендаций купить или продать.","NEXUS / МОНИТОРИНГ",()=>load(true)),
 chips(Object.entries(tf),picked,x=>{signalTf=x;show(route);},"Интервал наблюдений"),list,
 el("p","qt-note","Метод: средняя цена закрытия за 7 и 21 завершённую свечу. Это описание прошлых данных. Сделки не выполняются."));
 notice(list,"Рассчитываем наблюдения…");
 async function load(force){
  const rev=++revision, watch=Array.from(new Set(["BTCUSDT","ETHUSDT","SOLUSDT",...prefs.watch])).slice(0,4);
  const out=await Promise.allSettled(watch.map(s=>kData(s,picked,force)));
  if(epoch!==run||rev!==revision)return;
  list.replaceChildren(...out.map((item,i)=>{
   const s=watch[i], c=card(section(asset(s)+" / USDT",tf[picked]));
   const ms={15:900000,60:3600000,240:14400000,D:86400000}[picked];
   const rows=item.status==="fulfilled"?item.value.rows.filter(x=>x[0]+ms<=Date.now()):[];
   if(rows.length<21){c.append(el("p","qt-note","Недостаточно завершённых свечей."));return c;}
   const closes=rows.map(o=>o[4]);const avg=n=>closes.slice(-n).reduce((a,b)=>a+b,0)/n;
   const delta=(avg(7)/avg(21)-1)*100;
   const name=Math.abs(delta)<.15?"Средние близки":delta>0?"Короткая средняя выше":"Короткая средняя ниже";
   c.append(el("strong","qt-observation"+tone(delta),name),el("p","qt-note","Разница средних: "+pct(delta)),topSource(item.value),makeButton("Смотреть график →","qt-chip",()=>{interval=picked;selectSym(s);}));return c;
  }));
 }
 load(false);
}
function renderStrategies(target){
 const list=el("div","qt-grid");
 for(const x of doctrines){
  const d=el("details","qt-card qt-details");const sum=el("summary",null);sum.append(el("small","qt-kick-tag",x.tag),el("h3",null,x.title),el("span","qt-note",x.description));
  d.append(sum,el("p","qt-note",x.detail));list.append(d);
 }
 target.append(head("Стратегии","Проверяй идеи на исторических данных.","NEXUS / ОБУЧЕНИЕ"),list,makeButton("Посмотреть рыночные наблюдения →","qt-action",()=>nav("signals")),el("p","qt-note","Примеры учебные. Автоматическая торговля не подключена."));
}
function renderPortfolio(target,run){
 const overview=el("div","qt-portfolio"), entries=el("div","qt-grid"), form=el("form","qt-card qt-form"), status=el("p","qt-source");
 status.setAttribute("role","status");
 const selector=dropdown([...new Set([...core,...prefs.watch,...prefs.positions.map(p=>p.symbol)])].map(s=>[s,asset(s)+"/USDT"]),"BTCUSDT","Монета",()=>{});
 const field=(title,max)=>{const wrap=el("label","qt-field");const i=el("input","qt-input");i.type="text";i.required=true;i.inputMode="decimal";i.maxLength=max;wrap.append(el("span",null,title),i);return [wrap,i];};
 const [qWrap,qInput]=field("Количество",16),[pWrap,pInput]=field("Цена входа, USDT",16);
 const btn=el("button","qt-action","Добавить позицию");btn.type="submit";
 form.append(section("Новая бумажная позиция","ЛОКАЛЬНО"),selector,qWrap,pWrap,btn,status);
 let d=null;
 function paint(){
  const rows=prefs.positions, lookup=new Map((d?.rows||[]).map(o=>[o.s,o.p]));let total=0,cost=0,coverage=0,entryTotal=0;
  entries.replaceChildren();
  rows.forEach(p=>{
   const cp=lookup.get(p.symbol);if(Number.isFinite(cp)){total+=cp*p.amount;cost+=p.cost*p.amount;coverage++;}
   entryTotal+=p.cost*p.amount;
   const c=card(section(asset(p.symbol)+"/USDT","БУМАЖНАЯ ПОЗИЦИЯ"));
   c.append(el("p","qt-note",prefs.hideBalances?"Количество и цена скрыты":num(p.amount,8)+" · вход "+price(p.cost)));
   if(!prefs.hideBalances)c.append(el("strong","qt-observation"+(Number.isFinite(cp)?tone(cp-p.cost):""),Number.isFinite(cp)?"Изм. стоимости: "+price((cp-p.cost)*p.amount):"Нет рыночной оценки"));
   c.append(makeButton("Удалить","qt-chip",()=>{prefs.positions=prefs.positions.filter(o=>o.id!==p.id);persist();paint();}));entries.append(c);
  });
  const title=!rows.length?"Нет позиций":prefs.hideBalances?"Баланс скрыт":coverage?price(total):"Оценка недоступна";
  const detail=!rows.length?"Добавь учебную запись вручную.":prefs.hideBalances?"Видимость меняется в настройках.":coverage?"Оценено "+coverage+" из "+rows.length+" · изменение "+price(total-cost):"Внесено по цене входа: "+price(entryTotal);
  overview.replaceChildren(el("span","qt-kick-tag","БУМАЖНЫЙ ПОРТФЕЛЬ"),el("strong","qt-price",title),el("p","qt-note",detail));if(d)overview.append(topSource(d));
 }
 function load(force){tickerData(force).then(next=>{if(epoch===run){d=next;paint();}}).catch(()=>{if(epoch===run){d=null;paint();}});}
 const numberFrom=s=>{const t=s.trim();return /^\d+(?:[.,]\d+)?$/.test(t)?Number(t.replace(",", ".")):NaN;};
 form.addEventListener("submit",e=>{
  e.preventDefault();const amount=numberFrom(qInput.value),cost=numberFrom(pInput.value);
  if(!safeSymbol(selector.value)||!Number.isFinite(amount)||!Number.isFinite(cost)||amount<=0||cost<=0||amount>1e12||cost>1e12){status.textContent="Введи положительные количество и цену.";return;}
  if(prefs.positions.length>=40){status.textContent="В портфеле уже 40 записей.";return;}
  const id=typeof global.crypto?.randomUUID==="function"?global.crypto.randomUUID():String(Date.now())+"-"+String(Math.random()).slice(2);
  prefs.positions.push({id,symbol:selector.value,amount,cost});const stored=persist();qInput.value="";pInput.value="";paint();status.textContent=stored?"Позиция добавлена.":"Позиция добавлена до закрытия страницы: браузер не сохранил данные.";
 });
 target.append(head("Портфель","Учебный учёт на этом устройстве. Биржевые счета не подключены.","NEXUS / ПОРТФЕЛЬ",()=>load(true)),card(overview),form,entries);
 paint();load(false);
}
function renderPremium(target){
 const h=card(el("span","qt-kick-tag","✦ SINGULARITY V2"),el("h3",null,"Расширенный набор инструментов"),el("p","qt-note","Платный тариф пока не открыт. Оплата и подписка не подключены."));
 h.classList.add("qt-gold");
 target.append(head("Премиум","Что доступно в приложении прямо сейчас.","NEXUS / ПРЕМИУМ"),h,card(section("Рынок и графики","ОТКРЫТО"),el("p","qt-note","Котировки и свечи из подключённых публичных источников."),makeButton("Перейти к рынку →","qt-chip",()=>nav("market"))),card(section("Личный портфель","ОТКРЫТО"),el("p","qt-note","Учебные позиции на устройстве, без переводов и сделок."),makeButton("Перейти к портфелю →","qt-chip",()=>nav("portfolio"))));
}
function renderProfile(target){
 const u=tg?.initDataUnsafe?.user;
 const alias=typeof u?.first_name==="string"&&u.first_name.trim()?u.first_name.trim().slice(0,50):"Гость";
 const account=card(section(alias,"ПРОФИЛЬ"),el("p","qt-note",u?"Имя получено из Telegram для отображения.":"Открой Mini App в Telegram, чтобы отобразилось твоё имя."));
 const links=el("div","qt-grid");
 for(const k of ["portfolio","settings","premium","strategies"]){links.append(makeButton(labels[k]+" →","qt-action",()=>nav(k)));}
 target.append(head("Профиль","Твои разделы и настройки устройства.","NEXUS / ПРОФИЛЬ"),account,links);
}
function renderSettings(target){
 const main=card(section("Внешний вид","НА ЭТОМ УСТРОЙСТВЕ"));const message=el("p","qt-note");message.setAttribute("role","status");
 for(const [key,title,desc] of [["compact","Компактный вид","Меньше отступы между рыночными строками."],["hideBalances","Скрыть суммы портфеля","Не показывать суммы в бумажном портфеле."]]){
  const label=el("label","qt-toggle-row");const txt=el("div");txt.append(el("b",null,title),el("small",null,desc));const i=el("input","qt-switch");i.type="checkbox";i.checked=prefs[key];i.addEventListener("change",()=>{prefs[key]=i.checked;shell.classList.toggle("qt-compact",prefs.compact);message.textContent=persist()?"Настройки сохранены.":"Эта настройка действует до закрытия страницы.";});label.append(txt,i);main.append(label);
 }
 main.append(message);target.append(head("Настройки","Выбери, как показывать рынок и суммы.","NEXUS / НАСТРОЙКИ"),main,card(section("Подключения","СТАТУС"),el("p","qt-note","Котировки загружаются из публичного источника. Уведомления, торговый доступ и платёжные данные здесь не подключаются.")));
}
const screens={terminal:renderTerminal,signals:renderSignals,market:renderMarket,strategies:renderStrategies,portfolio:renderPortfolio,premium:renderPremium,profile:renderProfile,settings:renderSettings};
function mount(container,opts={}){
 if(!container||typeof container.replaceChildren!=="function")throw TypeError("QuantTerminal.mount requires an element");
 if(stopRefresh){clearInterval(stopRefresh);stopRefresh=null;}
 epoch++;shell=container;shell.classList.add("qt-shell");tg=opts.telegram||null;navigate=typeof opts.onNavigate==="function"?opts.onNavigate:show;
}
function show(next){
 if(!shell||!Object.prototype.hasOwnProperty.call(screens,next))return false;
 route=next;epoch++;if(stopRefresh){clearInterval(stopRefresh);stopRefresh=null;}
 shell.classList.toggle("qt-compact",prefs.compact);shell.replaceChildren();screens[route](shell,epoch);return true;
}
function suspend(){epoch++;if(stopRefresh){clearInterval(stopRefresh);stopRefresh=null;}}
global.QuantTerminal=Object.freeze({mount,show,suspend,labels:Object.freeze(labels)});
})(window);