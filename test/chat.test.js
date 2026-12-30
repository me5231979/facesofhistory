import { describe, it } from "node:test";
import assert from "node:assert/strict";
import handler from "../api/chat.js";

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    ended: false,
    setHeader(key, value) { this.headers[key] = value; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; this.ended = true; return this; },
    write() { return true; },
    end() { this.ended = true; return this; },
  };
}

describe("chat handler", () => {
  it("returns the Kid Cuts question list", async () => {
    const res = mockRes();
    await handler({ method: "GET", url: "/api/chat?kids=douglass", headers: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.questions.length, 10);
    assert.equal(res.body.questions[0].id, 0);
  });

  it("rejects unknown methods and foreign POSTs", async () => {
    const methodRes = mockRes();
    await handler({ method: "PUT", url: "/api/chat", headers: {} }, methodRes);
    assert.equal(methodRes.statusCode, 405);

    const originRes = mockRes();
    await handler({
      method: "POST",
      url: "/api/chat",
      headers: { origin: "https://evil.example", "content-type": "application/json", "x-foh-chat": "1" },
      body: { character: "douglass", messages: [{ role: "user", content: "Hello" }] },
    }, originRes);
    assert.equal(originRes.statusCode, 403);
  });

  it("rejects a POST that is not JSON", async () => {
    const res = mockRes();
    await handler({
      method: "POST",
      url: "/api/chat",
      headers: {
        origin: "https://www.facesofhistory.ai",
        "x-foh-chat": "1",
        "content-type": "text/plain",
      },
      body: "hello",
    }, res);
    assert.equal(res.statusCode, 415);
  });
});
