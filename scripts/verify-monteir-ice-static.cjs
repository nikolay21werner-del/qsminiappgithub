"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {spawn} = require("node:child_process");
const {once} = require("node:events");
const net = require("node:net");
test("production server serves both Ice stylesheets and hero in correct content types", async t => {
  const reservation = net.createServer();
  reservation.listen(0,"127.0.0.1");
  await once(reservation,"listening");
  const {port} = reservation.address();
  await new Promise(resolve => reservation.close(resolve));
  const process = spawn(globalThis.process.execPath,["timeweb-server.cjs"],{
    env:{NODE_ENV:"production",PORT:String(port)},stdio:["ignore","pipe","pipe"]
  });
  t.after(() => process.kill());
  const base = "http://127.0.0.1:"+port;
  let home;
  for(let i=0;i<30;i++){
    try {home = await fetch(base+"/");break;} catch {await new Promise(r=>setTimeout(r,40));}
  }
  assert.equal(home?.status,200);
  const html=await home.text();
  assert.match(html,/monteir-ice\.css\?v=ice-frost-3/);
  assert.match(html,/Твоя зимняя студия/);
  assert.match(html,/id="mi-mark-ice"/);
  assert.match(html,/data-mx-collection="winter"/);
  assert.equal((html.match(/class="mi-feature-card"/g)||[]).length,3);
  const js=await fetch(base+"/nexus-app.js?v=ice-shell-3");
  assert.equal(js.status,200);
  assert.match(await js.text(),/setBottomBarColor/);
  assert.ok((html.match(/href="#i-polar-m"/g)||[]).length >= 3);
  for(const name of ["monteir-studio-theme.css","monteir-ice.css"]){
    const r=await fetch(base+"/"+name+"?v=ice-1");
    assert.equal(r.status,200);
    assert.match(r.headers.get("content-type"),/^text\/css/);
  }
  const hero=await fetch(base+"/assets/monteir-holiday/ice-hero.webp");
  assert.equal(hero.status,200);
  assert.match(hero.headers.get("content-type"),/^image\/webp/);
});
