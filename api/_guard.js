// Keeps strangers from spending the site's AI money.
// 1. Browser requests should come from our own pages. Origin, Referer, and a
//    custom header can all be set by a non-browser client, so they are a first
//    filter, not a security boundary.
// 2. Each visitor, and the site as a whole, has a limit by the hour and by the day.
//    When Redis REST credentials are set (Vercel KV or Upstash), counts use
//    atomic INCR so concurrent requests cannot undercount. Otherwise counts live
//    in Vercel's Runtime Cache, which every copy of this function shares. The
//    cache isn't a bank vault: two questions in the same instant can count as
//    one, and it can forget. The hard stop is the spend limit on the AI account.
import { getCache } from "@vercel/functions";

const MINUTE = 60, HOUR = 3600, DAY = 86400;
export const LIMITS = {
  visitor: [[20, 10 * MINUTE], [300, DAY]],
  site: [[400, HOUR], [2000, DAY]],
};
// If the shared count can't be read, this copy of the function answers only a few questions on its own.
export const BLIND = 10; // per copy, per 10 minutes
let blind = { from: 0, n: 0 };

const OURS = [
  /^https:\/\/(www\.)?facesofhistory\.ai$/,
  /^https:\/\/facesofhistory\.vercel\.app$/,
  /^https:\/\/facesofhistory-[a-z0-9-]+-mattestes523-7765s-projects\.vercel\.app$/,
];

function originAllowed(value) {
  if (typeof value !== "string") return false;
  return OURS.some((o) => o.test(value)) || (!process.env.VERCEL && /^http:\/\/localhost:\d+$/.test(value));
}

function header(req, name) {
  const headers = req.headers || {};
  const value = headers[name] ?? headers[name.toLowerCase()];
  return typeof value === "string" ? value : Array.isArray(value) ? value[0] : undefined;
}

export function fromOurPages(req) {
  const from = header(req, "origin"); // every browser sends this with a POST
  if (!originAllowed(from)) return false;

  // Extra browser signals. A script can forge them; a missing signal is allowed
  // so older browsers and privacy tools that strip Referer still work.
  const site = header(req, "sec-fetch-site");
  if (site && site !== "same-origin" && site !== "same-site") return false;

  const referer = header(req, "referer") || header(req, "referrer");
  if (referer) {
    try {
      if (!originAllowed(new URL(referer).origin)) return false;
    } catch {
      return false;
    }
  }

  // Our pages send this header. It stops naive cross-site form posts; it does
  // not stop a determined client that copies the request.
  if (header(req, "x-foh-chat") !== "1") return false;
  return true;
}

// Vercel sets x-real-ip itself, so a caller can't make one up.
export const visitorOf = (req) => String(header(req, "x-real-ip") || "unknown").slice(0, 64);

export function redisConfig(env = process.env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (typeof url === "string" && url && typeof token === "string" && token) {
    return { url: url.replace(/\/$/, ""), token };
  }
  return null;
}

async function redisCount(redis, name, seconds, fetchImpl) {
  const key = `chat-limits:${name}:${seconds}:${Math.floor(Date.now() / 1000 / seconds)}`;
  const res = await fetchImpl(`${redis.url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${redis.token}`, "Content-Type": "application/json" },
    body: JSON.stringify([
      ["SET", key, "0", "EX", seconds, "NX"],
      ["INCR", key],
    ]),
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  const data = await res.json();
  const incr = Array.isArray(data) ? data[1] : null;
  const n = Number(incr && typeof incr === "object" ? incr.result : incr);
  if (!Number.isFinite(n) || n < 1) throw new Error("redis incr");
  return n;
}

async function cacheCount(cache, name, seconds) {
  const key = `${name}:${seconds}:${Math.floor(Date.now() / 1000 / seconds)}`;
  const n = (Number(await cache.get(key)) || 0) + 1;
  await cache.set(key, n, { ttl: seconds });
  return n;
}

function overBlind() {
  const now = Date.now();
  if (now - blind.from > 10 * MINUTE * 1000) blind = { from: now, n: 0 };
  return ++blind.n > BLIND ? "site" : null;
}

export function resetBlindForTests() {
  blind = { from: 0, n: 0 };
}

// Returns "visitor", "site" or null. A visitor who's over the limit doesn't use up everyone else's.
export async function overLimit(who, deps = {}) {
  const fetchImpl = deps.fetch || fetch;
  try {
    const redis = deps.redis === undefined ? redisConfig() : deps.redis;
    const count = redis
      ? (name, seconds) => redisCount(redis, name, seconds, fetchImpl)
      : async (name, seconds) => {
          const cache = deps.cache ?? getCache({ namespace: "chat-limits" });
          return cacheCount(cache, name, seconds);
        };
    for (const [max, s] of LIMITS.visitor) if ((await count("v:" + who, s)) > max) return "visitor";
    for (const [max, s] of LIMITS.site) if ((await count("all", s)) > max) return "site";
    return null;
  } catch (e) {
    console.error("chat limits: the shared count can't be read", e?.message);
    return overBlind();
  }
}
