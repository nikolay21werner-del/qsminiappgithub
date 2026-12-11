const {chromium,devices}=require("playwright");
const assert=require("node:assert/strict");const path=require("node:path");
(async()=>{
 const executablePath=process.env.MONTEIR_CHROMIUM;
 const browser=await chromium.launch({...(executablePath?{executablePath}:{}),args:["--no-sandbox"]});

 const origin=process.env.MONTEIR_TEST_ORIGIN||"http://127.0.0.1:3107", room=await browser.newContext({...devices["iPhone 13"],defaultBrowserType:"chromium",locale:"ru-RU"});
 let errors=[],unsafe=[];
 await room.route("**/telegram-web-app.js",r=>r.fulfill({contentType:"application/javascript",body:'window.Telegram={WebApp:{ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},initData:"",BackButton:{show(){},hide(){},onClick(){}}}}'}));
 const page=await room.newPage(); page.on("pageerror",e=>errors.push(String(e)));page.on("request",r=>{if(r.method()==="POST")unsafe.push(r.url())});
 const check=async id=>{await page.locator('#view-'+id).waitFor({state:'visible'});const d=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,bg:getComputedStyle(document.body).getPropertyValue('--bg').trim()}));assert(d.scroll<=d.w+1,id+' overflow '+JSON.stringify(d));assert.equal(d.bg,'#081710');};
 await page.goto(origin);await page.locator("#nx-splash").waitFor({state:"hidden"});await check("studio");
 assert.equal(await page.title(),"MONTEIR AI · Новогодняя студия");
 assert(await page.locator(".mo-hero-image").evaluate(i=>i.complete&&i.naturalWidth>0));
 if(process.env.MONTEIR_CAPTURE)await page.screenshot({path:process.env.MONTEIR_CAPTURE+"/monteir-home.png"});
 await page.locator(".mx-tabbar [data-go=gallery]").click();await check("gallery");
 await page.getByRole("button",{name:"Новый год",exact:true}).click();
 assert.equal(await page.locator("#mx-trends article").count(),8);
 if(process.env.MONTEIR_CAPTURE)await page.screenshot({path:process.env.MONTEIR_CAPTURE+"/monteir-gallery.png"});
 await page.locator("#mx-query").fill("экспресс");
 assert.equal(await page.locator("#mx-trends article").count(),1);
 await page.locator("#mx-trends .mx-card-body").click();await check("trend");
 assert.equal(await page.locator("#mx-template-heading").innerText(),"Новогодний экспресс");
 await page.getByRole("button",{name:"Добавить своё фото",exact:true}).click();await check("reels");
 await page.locator("#nr-video-photo").setInputFiles(path.join(__dirname,"../assets/monteir-holiday/tree.webp"));
 await page.getByText("Фото готово. Отправки пока не было.").waitFor();
 await page.getByRole("button",{name:"Ночь чудес",exact:true}).click();
 assert.equal(await page.getByRole("button",{name:"Ночь чудес",exact:true}).getAttribute("aria-pressed"),"true");
 assert.match(await page.locator("#nr-video-prompt").inputValue(),/fireworks/);
 if(process.env.MONTEIR_CAPTURE)await page.screenshot({path:process.env.MONTEIR_CAPTURE+"/monteir-create.png"});
 for(const width of [320,390,430]){
  await page.setViewportSize({width,height:844});
  for(const id of ["studio","gallery","create","trend","reels","profile","login","creations","projects","wallet","settings","chat","voice","code","agents","tools","image","music","invite","lab","collage","nexus","help"]){
   await page.evaluate(id=>window.NexusUI.screen(id,{focus:false}),id);await check(id);
  }
 }
 assert.equal(await page.locator("#nx-login-bot").getAttribute("href"),"https://t.me/MONTEIR_AI_BOT?startapp");
 await page.evaluate(()=>window.NexusUI.screen("invite"));
 await page.evaluate(()=>Object.defineProperty(navigator,"share",{value:d=>{window.shared=d;return Promise.resolve()}}));
 await page.locator("#mx-invite-share").click();assert.equal(await page.evaluate(()=>window.shared.url),"https://t.me/MONTEIR_AI_BOT?startapp");
 await page.goto(origin);await page.locator("#nx-splash").waitFor({state:"hidden"});await page.locator(".mo-hero-cta").click();await check("reels");
 await page.locator(".mx-tabbar [data-go=create]").click();await check("create");await page.getByRole("button",{name:/Собрать коллаж/}).click();await check("collage");
 await page.locator("#nf-collage-files").setInputFiles([path.join(__dirname,"../assets/monteir-holiday/tree.webp"),path.join(__dirname,"../assets/monteir-holiday/express.webp")]);await page.locator("#nf-collage-build").click();
 await page.locator("#nf-collage-out img").waitFor({timeout:3000});
 assert.deepEqual(errors,[]);assert.deepEqual(unsafe,[]);
 await browser.close();console.log("PASS: 23 screens × 3 widths; home, seasonal filter, search, template, upload, style, sharing and local collage; no paid or outbound POSTs");
})().catch(e=>{console.error(e);process.exit(1)});
