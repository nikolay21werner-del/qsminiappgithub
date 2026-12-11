const assert=require("node:assert/strict");const {chromium,devices}=require("playwright");
const host=process.env.MONTEIR_TEST_ORIGIN||"http://127.0.0.1:3107";
(async()=>{
 const browser=await chromium.launch({...(process.env.MONTEIR_CHROMIUM?{executablePath:process.env.MONTEIR_CHROMIUM}:{}),args:["--no-sandbox"]});
 try{
  const c=await browser.newContext({...devices["iPhone 13"],defaultBrowserType:"chromium",locale:"ru-RU"});
  await c.route("**/telegram-web-app.js",r=>r.fulfill({contentType:"application/javascript",body:"window.Telegram={WebApp:{ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},initData:'',BackButton:{show(){},hide(){},onClick(){}}}}"}));
  const page=await c.newPage();const errors=[];const mp4=[];page.on("pageerror",e=>errors.push(String(e)));page.on("request",r=>{if(r.url().includes(".mp4"))mp4.push(r.url())});
  await page.goto(host);await page.locator("#nx-splash").waitFor({state:"hidden"});
  await page.getByText("330 фото и 64 видео",{exact:true}).waitFor();
  assert.equal(await page.locator("#mo-home-media-grid button").count(),4);
  assert.deepEqual(mp4,[]);
  const initialUrl=page.url();
  await page.locator("#mo-home-media-grid button").first().click();
  await page.waitForFunction(()=>document.querySelector("#mo-media-dialog img")?.naturalWidth>0);
  assert.equal(page.url(),initialUrl);
  await page.getByRole("button",{name:"Закрыть",exact:true}).click();
  await page.locator("#mo-home-media-grid button").nth(1).click();
  await page.waitForFunction(()=>document.querySelector("#mo-media-dialog video")?.readyState>=1);
  assert.equal(page.url(),initialUrl);
  await page.getByRole("button",{name:"Закрыть",exact:true}).click();
  assert(mp4.length>0);mp4.length=0;
  await page.getByRole("button",{name:"Все видео",exact:true}).click();
  await page.getByText("Показано 24 из 64").waitFor();
  await page.locator(".mx-tabbar [data-go=studio]").click();
  await page.getByRole("button",{name:"Смотреть все →",exact:true}).click();
  await page.getByText("Показано 24 из 330").waitFor();
  assert.deepEqual(mp4,[]);
  await page.locator(".mx-tabbar [data-go=gallery]").click();await page.getByRole("button",{name:"Фото и видео",exact:true}).click();
  assert.equal(await page.locator("[data-mo-kind]").count(),2);
  assert.equal(await page.locator("[data-mo-source]").count(),0);
  assert.equal(await page.locator("#mo-media-grid button").count(),24);
  assert.equal(await page.locator("#mo-media-grid button[aria-label='Открыть фото']").count(),24);
  await page.getByRole("button",{name:"Показать ещё"}).click();
  await page.getByText("Показано 48 из 330").waitFor();
  await page.getByRole("button",{name:"Видео",exact:true}).click();
  await page.getByText("Показано 24 из 64").waitFor();
  assert.equal(await page.locator("#mo-media-grid button[aria-label='Смотреть видео']").count(),24);
  assert.deepEqual(mp4,[]);
  assert.doesNotMatch(await page.locator("#view-materials").innerText(),/matrix|goddess/i);
  await page.locator("#mo-media-grid button").first().click();await page.locator("#mo-media-dialog video").waitFor();
  await page.waitForFunction(()=>document.querySelector("#mo-media-dialog video")?.readyState>=1);
  assert.equal(await page.locator("#mo-media-caption").innerText(),"Видео");
  assert(mp4.length>0);
  await page.getByRole("button",{name:"Закрыть",exact:true}).click();
  await page.getByRole("button",{name:"Фото",exact:true}).click();
  await page.getByText("Показано 24 из 330").waitFor();
  await page.locator("#mo-media-grid button").first().click();await page.waitForFunction(()=>document.querySelector("#mo-media-dialog img")?.naturalWidth>0);
  assert.equal(await page.locator("#mo-media-caption").innerText(),"Фото");
  await page.getByRole("button",{name:"Закрыть",exact:true}).click();
  await page.setViewportSize({width:320,height:780});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  assert.deepEqual(errors,[]);
  const list=await (await c.request.get(host+"/assets/monteir-gallery/catalog.json")).json();
  assert.equal(list.filter(i=>i.kind==="photo").length,330);assert.equal(list.filter(i=>i.kind==="video").length,64);
  const scope="/assets/monteir-gallery/";
  for(const removed of ["matrix/438-1.webp","goddess/3199-1.mp4","goddess/3199-1-poster.webp"]){
   assert.equal((await c.request.head(host+scope+removed)).status(),404);
  }
  const video=list.find(i=>i.kind==="video");const url=host+scope+video.source+"/"+video.id+".mp4";
  const range=await c.request.get(url,{headers:{Range:"bytes=0-127"}});
  assert.equal(range.status(),206);assert.equal((await range.body()).length,128);assert.match(range.headers()["content-range"],/^bytes 0-127\/\d+$/);
  assert.equal((await c.request.get(url,{headers:{Range:"bytes=1000000000-"}})).status(),416);
  // One URL check for every optimized item and every video poster.
  for(let i=0;i<list.length;i+=18)await Promise.all(list.slice(i,i+18).flatMap(m=>{
   const base=host+scope+m.source+"/"+m.id;
   const check=async path=>{const r=await c.request.head(path);assert.equal(r.status(),200,path);assert(Number(r.headers()["content-length"])>0,path)};
   return m.kind==="photo"?[check(base+".webp")]:[check(base+".mp4"),check(base+"-poster.webp")];
  }));
  console.log("PASS: 394 files, 64 posters, 24 items per page, separate photo and video tabs, photo and video previews, mobile layout and byte ranges.");
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
