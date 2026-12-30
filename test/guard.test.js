import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  fromOurPages,
  overLimit,
  redisConfig,
  resetBlindForTests,
  visitorOf,
  LIMITS,
  BLIND,
} from "../api/_guard.js";

function req(headers) {
  return { headers };
}

function memoryCache() {
  const store = new Map();
  return {
    store,
    async get(key) { return store.has(key) ? store.get(key) : null; },
    async set(key, value) { store.set(key, value); },
  };
}

describe("fromOurPages", () => {
  const ours = {
    origin: "https://www.facesofhistory.ai",
    "x-foh-chat": "1",
  };

  it("allows the live site with the chat header", () => {
    assert.equal(fromOurPages(req(ours)), true);
    assert.equal(fromOurPages(req({ ...ours, origin: "https://facesofhistory.ai" })), true);
    assert.equal(fromOurPages(req({ ...ours, origin: "https://facesofhistory.vercel.app" })), true);
  });

  it("rejects a missing or foreign origin", () => {
    assert.equal(fromOurPages(req({ "x-foh-chat": "1" })), false);
    assert.equal(fromOurPages(req({ origin: "https://evil.example", "x-foh-chat": "1" })), false);
  });

  it("rejects a missing chat header", () => {
    assert.equal(fromOurPages(req({ origin: "https://www.facesofhistory.ai" })), false);
  });

  it("rejects a cross-site fetch or foreign referer", () => {
    assert.equal(fromOurPages(req({ ...ours, "sec-fetch-site": "cross-site" })), false);
    assert.equal(fromOurPages(req({ ...ours, referer: "https://evil.example/page" })), false);
  });

  it("allows a matching referer and same-origin fetch", () => {
    assert.equal(fromOurPages(req({
      ...ours,
      "sec-fetch-site": "same-origin",
      referer: "https://www.facesofhistory.ai/samuel-mudd",
    })), true);
  });

  it("allows localhost only when not running on Vercel", () => {
    const local = { origin: "http://localhost:8000", "x-foh-chat": "1" };
    const previous = process.env.VERCEL;
    delete process.env.VERCEL;
    assert.equal(fromOurPages(req(local)), true);
    process.env.VERCEL = "1";
    assert.equal(fromOurPages(req(local)), false);
    if (previous === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previous;
  });
});

describe("visitorOf", () => {
  it("uses the platform IP header", () => {
    assert.equal(visitorOf(req({ "x-real-ip": "203.0.113.9" })), "203.0.113.9");
    assert.equal(visitorOf(req({})), "unknown");
  });
});

describe("redisConfig", () => {
  it("reads Vercel KV or Upstash REST credentials", () => {
    assert.deepEqual(redisConfig({
      KV_REST_API_URL: "https://example.upstash.io/",
      KV_REST_API_TOKEN: "token",
    }), { url: "https://example.upstash.io", token: "token" });
    assert.deepEqual(redisConfig({
      UPSTASH_REDIS_REST_URL: "https://upstash.example",
      UPSTASH_REDIS_REST_TOKEN: "abc",
    }), { url: "https://upstash.example", token: "abc" });
    assert.equal(redisConfig({}), null);
  });
});

describe("overLimit", () => {
  beforeEach(() => resetBlindForTests());

  it("allows traffic under the visitor and site caps", async () => {
    const cache = memoryCache();
    assert.equal(await overLimit("203.0.113.9", { cache, redis: null }), null);
  });

  it("stops a visitor who exceeds the short window", async () => {
    const cache = memoryCache();
    const [max] = LIMITS.visitor[0];
    let last = null;
    for (let i = 0; i < max + 1; i++) last = await overLimit("203.0.113.9", { cache, redis: null });
    assert.equal(last, "visitor");
  });

  it("does not spend the site budget after a visitor is already over", async () => {
    const cache = memoryCache();
    const [max] = LIMITS.visitor[0];
    for (let i = 0; i < max + 1; i++) await overLimit("203.0.113.9", { cache, redis: null });
    const siteKeys = [...cache.store.keys()].filter((k) => k.startsWith("all:"));
    assert.equal(siteKeys.length, LIMITS.site.length);
    for (const key of siteKeys) assert.equal(cache.store.get(key), max);
  });

  it("uses atomic Redis increments when a shared store is configured", async () => {
    const counts = new Map();
    const fetchImpl = async (_url, opts) => {
      const commands = JSON.parse(opts.body);
      const key = commands[1][1];
      const n = (counts.get(key) || 0) + 1;
      counts.set(key, n);
      return { ok: true, json: async () => [{ result: "OK" }, { result: n }] };
    };
    const redis = { url: "https://redis.example", token: "t" };
    assert.equal(await overLimit("198.51.100.2", { redis, fetch: fetchImpl }), null);
    const [max] = LIMITS.visitor[0];
    let last = null;
    for (let i = 1; i < max + 1; i++) last = await overLimit("198.51.100.2", { redis, fetch: fetchImpl });
    assert.equal(last, "visitor");
  });

  it("falls back to a small per-copy budget when the shared count fails", async () => {
    const cache = {
      async get() { throw new Error("cache down"); },
      async set() { throw new Error("cache down"); },
    };
    let last = null;
    for (let i = 0; i < BLIND; i++) last = await overLimit("203.0.113.9", { cache, redis: null });
    assert.equal(last, null);
    assert.equal(await overLimit("203.0.113.9", { cache, redis: null }), "site");
  });
});
