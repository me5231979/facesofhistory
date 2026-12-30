// Validates and cleans the visitor conversation before it reaches the models.
import { redact } from "./_redact.js";

export const MAX_TURNS = 16;          // total messages kept from the conversation
export const MAX_CHARS = 500;         // per visitor message

export function cleanMessages(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const msgs = raw.slice(-MAX_TURNS).map((m) => ({
    role: m && m.role === "assistant" ? "assistant" : "user",
    content: typeof m?.content === "string" ? redact(m.content.trim().slice(0, MAX_CHARS * 2)) : "",
  }));
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  for (let i = 0; i < msgs.length; i++) {
    if (!msgs[i].content) return null;
    if (i > 0 && msgs[i].role === msgs[i - 1].role) return null;
  }
  if (msgs[msgs.length - 1].content.length > MAX_CHARS) return null;
  return msgs;
}
