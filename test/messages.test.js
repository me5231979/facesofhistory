import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cleanMessages, MAX_CHARS } from "../api/_messages.js";

describe("cleanMessages", () => {
  it("accepts a simple user turn", () => {
    assert.deepEqual(cleanMessages([{ role: "user", content: "How did you learn to read?" }]), [
      { role: "user", content: "How did you learn to read?" },
    ]);
  });

  it("rejects empty, non-array, and assistant-ending histories", () => {
    assert.equal(cleanMessages(null), null);
    assert.equal(cleanMessages([]), null);
    assert.equal(cleanMessages([{ role: "assistant", content: "Hello" }]), null);
    assert.equal(cleanMessages([
      { role: "user", content: "Hi" },
      { role: "assistant", content: "Hello" },
    ]), null);
  });

  it("rejects consecutive turns from the same role and blank content", () => {
    assert.equal(cleanMessages([
      { role: "user", content: "One" },
      { role: "user", content: "Two" },
    ]), null);
    assert.equal(cleanMessages([{ role: "user", content: "   " }]), null);
  });

  it("keeps only the last turns and redacts personal details", () => {
    const raw = [];
    for (let i = 0; i < 10; i++) {
      raw.push({ role: "user", content: `Question ${i} from me@example.com` });
      raw.push({ role: "assistant", content: `Answer ${i}` });
    }
    raw.push({ role: "user", content: "Final question" });
    const cleaned = cleanMessages(raw);
    // slice(-16) can start on an assistant turn, which is then dropped.
    assert.equal(cleaned.length, 15);
    assert.equal(cleaned[0].role, "user");
    assert.equal(cleaned[0].content, "Question 3 from [email removed]");
    assert.equal(cleaned.at(-1).content, "Final question");
  });

  it("rejects a latest question over the character limit", () => {
    assert.equal(cleanMessages([{ role: "user", content: "x".repeat(MAX_CHARS + 1) }]), null);
  });
});
