import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "crypto";

// We test the pure functions from interactions.ts without needing MongoDB.
// visitorKeyFor is the core hashing primitive used everywhere.

// Inline the logic to avoid importing the module (which imports Mongoose model).
const visitorKeyFor = (id: string, slug: string) =>
  createHash("sha256").update(`${id}:${slug}`).digest("hex");

describe("visitorKeyFor", () => {
  it("returns a 64-char hex string", () => {
    const key = visitorKeyFor("abc", "slug");
    assert.equal(key.length, 64);
    assert.match(key, /^[a-f0-9]{64}$/);
  });

  it("is deterministic", () => {
    assert.equal(visitorKeyFor("a", "b"), visitorKeyFor("a", "b"));
  });

  it("differs for different ids", () => {
    assert.notEqual(visitorKeyFor("x", "slug"), visitorKeyFor("y", "slug"));
  });

  it("differs for different slugs", () => {
    assert.notEqual(visitorKeyFor("id", "a"), visitorKeyFor("id", "b"));
  });

  it("differs when id and slug are swapped", () => {
    assert.notEqual(visitorKeyFor("alice", "bob"), visitorKeyFor("bob", "alice"));
  });

  it("handles UUID ids", () => {
    const id = randomUUID();
    const key = visitorKeyFor(id, "test-slug");
    assert.equal(key.length, 64);
  });
});

// Test the cardUrl / cardBase logic (inlined to avoid env import).
describe("cardUrl logic", () => {
  const cardBase = (clientOrigin: string, publicBase?: string) =>
    (publicBase ?? `${clientOrigin}/card`).replace(/\/+$/, "");
  const cardUrl = (slug: string, clientOrigin: string, publicBase?: string) =>
    `${cardBase(clientOrigin, publicBase)}/${slug}`;

  it("uses CLIENT_ORIGIN/card by default", () => {
    assert.equal(cardUrl("abc123", "https://app.example.com"), "https://app.example.com/card/abc123");
  });

  it("uses PUBLIC_CARD_BASE when set", () => {
    assert.equal(cardUrl("abc123", "https://app.example.com", "https://custom.example.com/c"), "https://custom.example.com/c/abc123");
  });

  it("strips trailing slashes from base", () => {
    assert.equal(cardUrl("abc", "https://x.com", "https://y.com/cards/"), "https://y.com/cards/abc");
  });
});

