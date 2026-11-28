import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  registerSchema, loginSchema, cardInput, photoEdit, photoOrder,
  coverInput, photoMeta, privacyInput, unlockInput, guestbookInput,
  guestbookFlag, reactionInput,
} from "../schemas.js";

/* ------------------------------------------------------------------ */
/*  registerSchema                                                     */
/* ------------------------------------------------------------------ */
describe("registerSchema", () => {
  it("accepts valid input", () => {
    const r = registerSchema.safeParse({ name: "Ada", email: "ada@test.com", password: "supersecure1" });
    assert.ok(r.success);
    assert.equal(r.data.name, "Ada");
  });
  it("trims name", () => {
    const r = registerSchema.safeParse({ name: "  Ada  ", email: "a@b.com", password: "supersecure1" });
    assert.ok(r.success);
    assert.equal(r.data.name, "Ada");
  });
  it("rejects empty name", () => {
    assert.ok(!registerSchema.safeParse({ name: "", email: "a@b.com", password: "supersecure1" }).success);
  });
  it("rejects short password", () => {
    assert.ok(!registerSchema.safeParse({ name: "A", email: "a@b.com", password: "short" }).success);
  });
  it("rejects invalid email", () => {
    assert.ok(!registerSchema.safeParse({ name: "A", email: "nope", password: "supersecure1" }).success);
  });
  it("rejects missing fields", () => {
    assert.ok(!registerSchema.safeParse({}).success);
  });
  it("normalises email case and whitespace", () => {
    const r = registerSchema.safeParse({ name: "Ada", email: "  Ada@Example.COM  ", password: "supersecure1" });
    assert.ok(r.success);
    assert.equal(r.data.email, "ada@example.com");
  });
});

/* ------------------------------------------------------------------ */
/*  loginSchema                                                        */
/* ------------------------------------------------------------------ */
describe("loginSchema", () => {
  it("accepts valid input", () => {
    assert.ok(loginSchema.safeParse({ email: "a@b.com", password: "x" }).success);
  });
  it("rejects missing password", () => {
    assert.ok(!loginSchema.safeParse({ email: "a@b.com" }).success);
  });
  it("rejects invalid email", () => {
    assert.ok(!loginSchema.safeParse({ email: "bad", password: "x" }).success);
  });
  it("normalises email case", () => {
    const r = loginSchema.safeParse({ email: "ADA@TEST.COM", password: "x" });
    assert.ok(r.success);
    assert.equal(r.data.email, "ada@test.com");
  });
});

/* ------------------------------------------------------------------ */
/*  photoEdit                                                          */
/* ------------------------------------------------------------------ */
describe("photoEdit", () => {
  it("accepts empty object (all optional)", () => {
    assert.ok(photoEdit.safeParse({}).success);
  });
  it("accepts full valid edit", () => {
    assert.ok(photoEdit.safeParse({ look: "golden", frame: "polaroid", captionStyle: "handwritten", rotation: 90, vignette: true, grain: false }).success);
  });
  it("rejects unknown look", () => {
    assert.ok(!photoEdit.safeParse({ look: "neon" }).success);
  });
  it("rejects invalid rotation", () => {
    assert.ok(!photoEdit.safeParse({ rotation: 45 }).success);
  });
  it("rejects extra keys (strict)", () => {
    assert.ok(!photoEdit.safeParse({ brightness: 5 }).success);
  });
});

/* ------------------------------------------------------------------ */
/*  cardInput                                                          */
/* ------------------------------------------------------------------ */
describe("cardInput", () => {
  const minimal = { occasion: "birthday", creatorName: "Me", recipientName: "You" };
  it("accepts minimal card", () => {
    assert.ok(cardInput.safeParse(minimal).success);
  });
  it("rejects missing occasion", () => {
    assert.ok(!cardInput.safeParse({ creatorName: "Me", recipientName: "You" }).success);
  });
  it("rejects missing creatorName", () => {
    assert.ok(!cardInput.safeParse({ occasion: "birthday", recipientName: "You" }).success);
  });
  it("accepts full card with all optional fields", () => {
    const full = {
      ...minimal,
      title: "Happy Birthday!",
      dedication: "You are the best.",
      coverPhotoId: "507f1f77bcf86cd799439011",
      startDate: "2025-01-01",
      celebrationDate: "2025-06-15",
      letter: { body: "Dear friend...", signature: "Love", font: "handwritten" },
      closingMessage: "See you soon",
      greeting: { eyebrow: "Hey", headline: "Tada", subtitle: "Surprise!", sticker: "🎉", showCountdown: true, reveal: "envelope" },
      gift: { enabled: true, title: "A mix tape", message: "All our songs", emoji: "🎶" },
      memories: [{ title: "Trip", description: "That one weekend" }],
      design: { theme: "romantic-pink", layout: "editorial", galleryStyle: "masonry", animation: "subtle", petals: true, confetti: false, sections: ["greeting", "gallery"] },
      music: { trackId: "song-1", volume: 0.7 },
    };
    assert.ok(cardInput.safeParse(full).success);
  });
  it("rejects invalid startDate format", () => {
    assert.ok(!cardInput.safeParse({ ...minimal, startDate: "Jan 1" }).success);
  });
  it("rejects invalid coverPhotoId format", () => {
    assert.ok(!cardInput.safeParse({ ...minimal, coverPhotoId: "not-an-objectid" }).success);
  });
  it("rejects too many memories (>40)", () => {
    const memories = Array.from({ length: 41 }, (_, i) => ({ title: `M${i}`, description: "x" }));
    assert.ok(!cardInput.safeParse({ ...minimal, memories }).success);
  });
  it("accepts letter font options", () => {
    for (const font of ["serif", "handwritten", "sans"]) {
      assert.ok(cardInput.safeParse({ ...minimal, letter: { body: "hi", font } }).success);
    }
  });
  it("rejects unknown letter font", () => {
    assert.ok(!cardInput.safeParse({ ...minimal, letter: { body: "hi", font: "comic-sans" } }).success);
  });
  it("rejects extra top-level keys (strict)", () => {
    assert.ok(!cardInput.safeParse({ ...minimal, hackField: true }).success);
  });
  it("accepts design decor options", () => {
    const r = cardInput.safeParse({
      ...minimal,
      design: {
        theme: "t", layout: "l", galleryStyle: "g", animation: "off", petals: false, confetti: false, sections: [],
        decor: { tape: "washi-gold", corners: "deckle", paper: "linen", stickers: ["🌸"], seal: true },
      },
    });
    assert.ok(r.success);
  });
});

/* ------------------------------------------------------------------ */
/*  photoOrder                                                         */
/* ------------------------------------------------------------------ */
describe("photoOrder", () => {
  it("accepts valid order", () => {
    assert.ok(photoOrder.safeParse({ order: ["507f1f77bcf86cd799439011"] }).success);
  });
  it("accepts empty order", () => {
    assert.ok(photoOrder.safeParse({ order: [] }).success);
  });
  it("rejects invalid objectId in order", () => {
    assert.ok(!photoOrder.safeParse({ order: ["not-valid"] }).success);
  });
  it("rejects too many items (>30)", () => {
    const order = Array.from({ length: 31 }, () => "507f1f77bcf86cd799439011");
    assert.ok(!photoOrder.safeParse({ order }).success);
  });
});

/* ------------------------------------------------------------------ */
/*  coverInput                                                         */
/* ------------------------------------------------------------------ */
describe("coverInput", () => {
  it("accepts valid photoId", () => {
    assert.ok(coverInput.safeParse({ photoId: "507f1f77bcf86cd799439011" }).success);
  });
  it("rejects invalid photoId", () => {
    assert.ok(!coverInput.safeParse({ photoId: "abc" }).success);
  });
  it("rejects missing photoId", () => {
    assert.ok(!coverInput.safeParse({}).success);
  });
});

/* ------------------------------------------------------------------ */
/*  photoMeta                                                          */
/* ------------------------------------------------------------------ */
describe("photoMeta", () => {
  it("accepts empty object (all optional)", () => {
    assert.ok(photoMeta.safeParse({}).success);
  });
  it("accepts caption, date, location, sticker", () => {
    assert.ok(photoMeta.safeParse({ caption: "Sunset", date: "Summer 2024", location: "Goa", sticker: "🌅" }).success);
  });
  it("accepts nested edit", () => {
    assert.ok(photoMeta.safeParse({ edit: { look: "warm", grain: true } }).success);
  });
  it("rejects caption over 200 chars", () => {
    assert.ok(!photoMeta.safeParse({ caption: "x".repeat(201) }).success);
  });
  it("rejects extra keys (strict)", () => {
    assert.ok(!photoMeta.safeParse({ secret: true }).success);
  });
});

/* ------------------------------------------------------------------ */
/*  privacyInput                                                       */
/* ------------------------------------------------------------------ */
describe("privacyInput", () => {
  it("accepts unlisted mode", () => {
    assert.ok(privacyInput.safeParse({ mode: "unlisted" }).success);
  });
  it("accepts password mode with password", () => {
    assert.ok(privacyInput.safeParse({ mode: "password", password: "secret123" }).success);
  });
  it("rejects unknown mode", () => {
    assert.ok(!privacyInput.safeParse({ mode: "public" }).success);
  });
  it("rejects password shorter than 6", () => {
    assert.ok(!privacyInput.safeParse({ mode: "password", password: "short" }).success);
  });
  it("accepts guestbook flag", () => {
    assert.ok(privacyInput.safeParse({ mode: "unlisted", guestbook: true }).success);
  });
  it("accepts nullable expiresAt", () => {
    assert.ok(privacyInput.safeParse({ mode: "unlisted", expiresAt: null }).success);
  });
  it("accepts ISO datetime expiresAt", () => {
    assert.ok(privacyInput.safeParse({ mode: "unlisted", expiresAt: "2025-12-31T23:59:59Z" }).success);
  });
  it("rejects missing mode", () => {
    assert.ok(!privacyInput.safeParse({}).success);
  });
});

/* ------------------------------------------------------------------ */
/*  unlockInput                                                        */
/* ------------------------------------------------------------------ */
describe("unlockInput", () => {
  it("accepts valid password", () => {
    assert.ok(unlockInput.safeParse({ password: "mypass" }).success);
  });
  it("rejects password over 64 chars", () => {
    assert.ok(!unlockInput.safeParse({ password: "x".repeat(65) }).success);
  });
  it("rejects missing password", () => {
    assert.ok(!unlockInput.safeParse({}).success);
  });
});

/* ------------------------------------------------------------------ */
/*  guestbookInput                                                     */
/* ------------------------------------------------------------------ */
describe("guestbookInput", () => {
  it("accepts valid entry", () => {
    assert.ok(guestbookInput.safeParse({ message: "Happy birthday!" }).success);
  });
  it("accepts name and emoji", () => {
    assert.ok(guestbookInput.safeParse({ name: "Ana", message: "Wonderful!", emoji: "💗" }).success);
  });
  it("rejects empty message", () => {
    assert.ok(!guestbookInput.safeParse({ message: "" }).success);
  });
  it("rejects message over 500 chars", () => {
    assert.ok(!guestbookInput.safeParse({ message: "x".repeat(501) }).success);
  });
  it("rejects missing message", () => {
    assert.ok(!guestbookInput.safeParse({}).success);
  });
  it("trims name", () => {
    const r = guestbookInput.safeParse({ name: "  Ana  ", message: "Hi" });
    assert.ok(r.success);
    assert.equal(r.data.name, "Ana");
  });
});

/* ------------------------------------------------------------------ */
/*  guestbookFlag                                                      */
/* ------------------------------------------------------------------ */
describe("guestbookFlag", () => {
  it("accepts hidden true", () => {
    assert.ok(guestbookFlag.safeParse({ hidden: true }).success);
  });
  it("accepts hidden false", () => {
    assert.ok(guestbookFlag.safeParse({ hidden: false }).success);
  });
  it("rejects missing hidden", () => {
    assert.ok(!guestbookFlag.safeParse({}).success);
  });
  it("rejects non-boolean", () => {
    assert.ok(!guestbookFlag.safeParse({ hidden: "yes" }).success);
  });
});

/* ------------------------------------------------------------------ */
/*  reactionInput                                                      */
/* ------------------------------------------------------------------ */
describe("reactionInput", () => {
  for (const kind of ["love", "smile", "tears", "wow", "hug"]) {
    it(`accepts kind="${kind}"`, () => {
      assert.ok(reactionInput.safeParse({ kind }).success);
    });
  }
  it("rejects unknown kind", () => {
    assert.ok(!reactionInput.safeParse({ kind: "angry" }).success);
  });
  it("rejects missing kind", () => {
    assert.ok(!reactionInput.safeParse({}).success);
  });
});

