import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { redact } from "../api/_redact.js";

describe("redact", () => {
  it("removes email addresses", () => {
    assert.equal(redact("Write to reader@example.com please"), "Write to [email removed] please");
  });

  it("removes common phone numbers", () => {
    assert.equal(redact("Call 415-555-2671 today"), "Call [phone removed] today");
    assert.equal(redact("Ring +44 20 7946 0958"), "Ring [phone removed]");
  });

  it("keeps years, dates, and year ranges", () => {
    assert.equal(redact("He died on April 14, 1865."), "He died on April 14, 1865.");
    assert.equal(redact("The war ran 1861-1865."), "The war ran 1861-1865.");
    assert.equal(redact("Born in 1818."), "Born in 1818.");
  });
});
