const assert=require("node:assert/strict");const {chromium,devices}=require("playwright");
const host=process.env.MONTEIR_TEST_ORIGIN||"http://127.0.0.1:3107";
(async()=>{
 const browser=await chromium.launch({...(process.env.MONTEIR_CHROMIUM?{executablePath:process.env.MONTEIR_CHROMIUM}:{}),args:["--no-sandbox"]});
 try{
  const c=await browser.newContext({...devices["iPhone 13"],defaultBrowserType:"chromium",locale:"ru-RU"});
  await c.route("**/telegram-web-app.js",r=>r.fulfill({contentType:"application/javascript",body:"window.Telegram={WebApp:{ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},initData:'',BackButton:{show(){},hide(){},onClick(){}}}}"}));
  const page=await c.newPage();const errors=[];const mp4=[];page.on("pageerror",e=>errors.push(String(e)));page.on("request",r=>{if(r.url().includes(".mp4"))mp4.push(r.url())});
  await page.goto(host);await page.locator("#nx-splash").waitFor({state:"hidden"});
  await page.locator(".mx-tabbar [data-go=gallery]").click();await page.getByRole("button",{name:"Коллекции Matrix и GODDESS"}).click();
  await page.getByText("Показано 24 из 396").waitFor();
  assert.equal(await page.locator("#mo-media-grid button").count(),24);assert.deepEqual(mp4,[]);
  await page.getByRole("button",{name:"Показать ещё"}).click();
  await page.getByText("Показано 48 из 396").waitFor();
  await page.getByRole("button",{name:"GODDESS PROMPTS",exact:true}).click();
  await page.getByText("Показано 24 из 77").waitFor();
  await page.getByRole("button",{name:"Видео",exact:true}).click();
  await page.getByText("Показано 11 из 11").waitFor();
  assert.equal(await page.locator("#mo-media-grid button").count(),11);assert.deepEqual(mp4,[]);
  await page.locator("#mo-media-grid button").first().click();await page.locator("#mo-media-dialog video").waitFor();
  await page.waitForFunction(()=>document.querySelector("#mo-media-dialog video")?.readyState>=1);
  assert(mp4.length>0);
  await page.getByRole("button",{name:"Закрыть",exact:true}).click();
  await page.getByRole("button",{name:"Фото",exact:true}).click();
  await page.getByText("Показано 24 из 66").waitFor();
  await page.locator("#mo-media-grid button").first().click();await page.waitForFunction(()=>document.querySelector("#mo-media-dialog img")?.naturalWidth>0);
  await page.getByRole("button",{name:"Закрыть",exact:true}).click();
  await page.setViewportSize({width:320,height:780});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  assert.deepEqual(errors,[]);
  const list=await (await c.request.get(host+"/assets/monteir-gallery/catalog.json")).json();
  assert.equal(list.filter(i=>i.kind==="photo").length,331);assert.equal(list.filter(i=>i.kind==="video").length,65);
  const scope="/assets/monteir-gallery/";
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
  console.log("PASS: 396 files, 65 posters, 24 items per page, both collection filters, photo and video previews, mobile layout and byte ranges.");
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
