// Keeps strangers from spending the site's AI money.
// 1. Only the site's own pages may ask. 2. Each visitor, and the site as a whole, has a limit by the hour and by the day.
// Counts live in Vercel's Runtime Cache, which every copy of this function shares. The cache isn't a bank vault: two
// questions in the same instant can count as one, and it can forget. The hard stop is the spend limit on the AI account.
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
export function fromOurPages(req) {
  const from = req.headers.origin; // every browser sends this with a POST
  if (typeof from !== "string") return false;
  return OURS.some((o) => o.test(from)) || (!process.env.VERCEL && /^http:\/\/localhost:\d+$/.test(from));
}
// Vercel sets x-real-ip itself, so a caller can't make one up.
export const visitorOf = (req) => String(req.headers["x-real-ip"] || "unknown").slice(0, 64);

async function count(cache, name, seconds) {
  const key = `${name}:${seconds}:${Math.floor(Date.now() / 1000 / seconds)}`;
  const n = (Number(await cache.get(key)) || 0) + 1;
  await cache.set(key, n, { ttl: seconds });
  return n;
}
// Returns "visitor", "site" or null. A visitor who's over the limit doesn't use up everyone else's.
export async function overLimit(who, cache) {
  try {
    cache ??= getCache({ namespace: "chat-limits" });
    for (const [max, s] of LIMITS.visitor) if ((await count(cache, "v:" + who, s)) > max) return "visitor";
    for (const [max, s] of LIMITS.site) if ((await count(cache, "all", s)) > max) return "site";
    return null;
  } catch (e) {
    console.error("chat limits: the shared count can't be read", e?.message);
    const now = Date.now();
    if (now - blind.from > 10 * MINUTE * 1000) blind = { from: now, n: 0 };
    return ++blind.n > BLIND ? "site" : null;
  }
}
