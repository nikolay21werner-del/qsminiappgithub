"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
const handler = require("../api/ai/media");
const TEST_TOKEN = "test-only-fake-token", TEST_FAL_KEY = "test-only-fake-fal-key";
const requestId = "764cabcf-ce87-45be-a2e4-7e64b3cb6844";
const signature = "synthetic-telegram-signature";
function initData(id, age = 0) {
  const values = {
    auth_date: String(Math.floor(Date.now()/1000)-age), query_id: "test-local-only",
    signature, user: JSON.stringify({ id, first_name: "test" })
  };
  const joined = Object.keys(values).sort().map(k => k + "=" + values[k]).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(TEST_TOKEN).digest();
  return new URLSearchParams({ ...values,
    hash: createHmac("sha256", secret).update(joined).digest("hex") }).toString();
}
async function request(method, body) {
  const headers = {};
  const res = {
    statusCode: 0, setHeader(k,v){headers[k]=v;}, end(s) { this.json=JSON.parse(s); }
  };
  await handler({ method, headers: { "content-type": "application/json" }, body }, res);
  assert.equal(headers["Cache-Control"], "no-store");
  return { code:res.statusCode, ...res.json };
}
test("fal media: opt-in, Telegram ownership, mapped API, quotas, CDN constraints", async (t) => {
  const m = t.mock.method(globalThis, "fetch", async () => { throw Error("No external HTTP allowed"); });
  t.after(() => t.mock.restoreAll());
  process.env.FAL_KEY=TEST_FAL_KEY;
  process.env.TELEGRAM_BOT_TOKEN=TEST_TOKEN;
  process.env.NEXUS_MEDIA_TELEGRAM_IDS="101,102,103,104";
  delete process.env.NEXUS_MEDIA_ENABLED;
  assert.equal((await request("GET")).enabled,false);
  assert.equal((await request("POST",{action:"submit"})).code,503);
  process.env.NEXUS_MEDIA_ENABLED="true";
  assert.deepEqual((await request("GET")).kinds,{image:true,music:true});
  assert.equal((await request("POST",{action:"submit",initData:initData(100)})).code,403);
  assert.equal((await request("POST",{action:"submit",initData:initData(101,86403)})).code,401);
  assert.equal((await request("POST",{action:"submit",initData:initData(101)+"&auth_date=0"})).code,401);
  assert.equal((await request("POST",{action:"submit",initData:initData(101).replace(signature,"other")})).code,401);
  assert.equal((await request("POST",{action:"submit",initData:initData(101),kind:"constructor",prompt:"A demo"})).code,400);
  assert.equal(m.mock.callCount(),0);

  let musicStatus = "IN_QUEUE";
  m.mock.mockImplementation(async (url, opts) => {
    assert.equal(opts.redirect,"error");
    assert.equal(opts.headers.Authorization,"Key "+TEST_FAL_KEY);
    if (url === "https://queue.fal.run/fal-ai/flux/schnell"){
      const input=JSON.parse(opts.body);
      assert.equal(opts.method,"POST");
      assert.equal(opts.headers["X-Fal-Store-IO"],"0");
      assert.equal(input.num_images,1);
      assert.equal(input.enable_safety_checker,true);
      return Response.json({request_id:requestId,status_url:"https://bad.invalid"});
    }
    if (url === "https://queue.fal.run/fal-ai/minimax-music/v2.6"){
      const input=JSON.parse(opts.body);
      assert.equal(input.is_instrumental,!input.lyrics);
      assert.equal(input.enable_safety_checker,true);
      assert.equal(input.audio_setting.format,"mp3");
      return Response.json({request_id:requestId});
    }
    if (url === "https://queue.fal.run/fal-ai/minimax-music/requests/"+requestId+"/status"){
      return Response.json({ status:musicStatus });
    }
    if (url === "https://queue.fal.run/fal-ai/minimax-music/requests/"+requestId){
      return Response.json({audio:{url:"https://v3b.fal.media/files/demo/track.mp3",content_type:"audio/mpeg"}});
    }
    if (url === "https://queue.fal.run/fal-ai/flux/requests/"+requestId+"/status"){
      return Response.json({status:"COMPLETED"});
    }
    if (url === "https://queue.fal.run/fal-ai/flux/requests/"+requestId){
      return Response.json({images:[{url:"https://fal.media.example.test/files/demo/image.jpeg"}]});
    }
    assert.fail("Unexpected provider URL "+url);
  });

  const image = await request("POST",{action:"submit",initData:initData(101),kind:"image",prompt:"A demo"});
  assert.equal(image.code,202);
  assert.equal(image.status,"queued");
  assert.equal((await request("POST",{action:"submit",initData:initData(101),kind:"image",prompt:"A demo"})).code,429);
  assert.equal((await request("POST",{action:"check",initData:initData(102),job:image.job})).code,400);
  assert.equal((await request("POST",{action:"check",initData:initData(101),job:image.job})).code,502);
  const music = await request("POST",{action:"submit",initData:initData(102),kind:"music",prompt:"Electronic house, 123 BPM, warm bass"});
  const vocal = await request("POST",{action:"submit",initData:initData(103),kind:"music",prompt:"Upbeat synthpop, warm guitar",lyrics:"Original local fixture"});
  assert.equal(music.code,202);
  assert.equal(vocal.code,202);
  assert.equal((await request("POST",{action:"check",initData:initData(102),job:music.job})).status,"queued");
  musicStatus = "IN_PROGRESS";
  assert.equal((await request("POST",{action:"check",initData:initData(102),job:music.job})).status,"running");
  musicStatus = "COMPLETED";
  assert.deepEqual(await request("POST",{action:"check",initData:initData(102),job:music.job}),{
    code:200, status:"complete",kind:"music",url:"https://v3b.fal.media/files/demo/track.mp3",mimeType:"audio/mpeg"
  });
});
