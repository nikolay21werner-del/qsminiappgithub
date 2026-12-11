"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createImageClient } = require("../lib/monteir-timeweb-image.cjs");
const key = "test-key-not-a-real-credential";
const prompt = "Новогодний портрет у ёлки";

test("uses exactly one fixed Timeweb request and reads a hosted result without following its URL", async () => {
  let calls = 0;
  const generate = createImageClient({ transport: async (url, opts) => {
    calls++;
    assert.equal(url, "https://api.timeweb.ai/v1/images/generations");
    assert.equal(opts.headers.Authorization, "Bearer " + key);
    assert.equal(opts.method, "POST");
    assert.equal(opts.redirect, "error");
    assert.ok(opts.signal instanceof AbortSignal);
    assert.deepEqual(JSON.parse(opts.body), { model: "black_forest_labs/flux-2-max", prompt });
    return Response.json({ data: [{ url: "https://fixture.invalid/output.png" }] });
  } });
  assert.deepEqual(await generate({ key, prompt: " " + prompt + " ", model: "ignored", size: "ignored" }), {
    type: "provider-url", url: "https://fixture.invalid/output.png"
  });
  assert.equal(calls, 1);
});

test("handles a base64 PNG without any external fetch", async () => {
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jC1sAAAAASUVORK5CYII=";
  const generate = createImageClient({ transport: async () => Response.json({
    data: [{ b64_json: png }]
  }) });
  const result = await generate({ key, prompt });
  assert.equal(result.type, "image-bytes");
  assert.equal(result.mimeType, "image/png");
  assert.equal(result.bytes.toString("base64"), png);
});

test("no default transport or upstream call with malformed inputs", async () => {
  assert.throws(() => createImageClient(), /transport is required/);
  let calls = 0;
  const generate = createImageClient({ transport: async () => { calls++; } });
  await assert.rejects(generate({ key: "", prompt }), /invalid_key/);
  await assert.rejects(generate({ key, prompt: " " }), /invalid_prompt/);
  await assert.rejects(generate({ key, prompt: "a".repeat(601) }), /invalid_prompt/);
  assert.equal(calls, 0);
});

test("an upstream error does not retry and does not expose provider response text", async () => {
  let calls = 0;
  const generate = createImageClient({ transport: async () => {
    calls++;
    return Response.json({ error: "private details" }, { status: 402 });
  } });
  await assert.rejects(generate({ key, prompt }), e => e.message === "timeweb_image_rejected" && e.status === 402);
  assert.equal(calls, 1);
});

test("rejects malformed or oversized replies, unsafe URLs and non-raster payloads", async () => {
  for (const body of [
    { data: [] },
    { data: [{ url: "http://fixture.invalid/image.png" }] },
    { data: [{ url: "https://user:password@fixture.invalid/image.png" }] },
    { data: [{ b64_json: Buffer.from("<svg/>").toString("base64") }] },
    { data: [{ url: "https://fixture.invalid/1" }, { url: "https://fixture.invalid/2" }] },
  ]) {
    const generate = createImageClient({ transport: async () => Response.json(body) });
    await assert.rejects(generate({ key, prompt }), /invalid_image_reply/);
  }
  const generate = createImageClient({ transport: async () => new Response(" ".repeat(17 * 1024 * 1024)) });
  await assert.rejects(generate({ key, prompt }), /image_reply_too_large/);
});
