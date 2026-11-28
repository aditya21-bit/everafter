import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LOOKS, FRAMES, THEMES, OCCASIONS, LAYOUTS, GALLERY_STYLES, REVEALS,
  FONTS, ANIMATIONS, DECOR, STICKER_GROUPS, GREETING_STARTERS,
  LETTER_PROMPTS, MEMORY_PROMPTS, GIFT_IDEAS, MUSIC_TRACKS,
  lookEffects, frameStyle,
} from "../presets.js";

/* ------------------------------------------------------------------ */
/*  Preset arrays are non-empty and have unique ids                    */
/* ------------------------------------------------------------------ */
const presetSets: [string, { id: string }[]][] = [
  ["LOOKS", LOOKS],
  ["FRAMES", FRAMES],
  ["THEMES", THEMES],
  ["OCCASIONS", OCCASIONS],
  ["LAYOUTS", LAYOUTS],
  ["GALLERY_STYLES", GALLERY_STYLES],
  ["REVEALS", REVEALS],
  ["FONTS", FONTS],
  ["ANIMATIONS", ANIMATIONS],
  ["MUSIC_TRACKS", MUSIC_TRACKS],
];

for (const [name, items] of presetSets) {
  describe(name, () => {
    it("is non-empty", () => assert.ok(items.length > 0));
    it("has unique ids", () => {
      const ids = items.map(i => i.id);
      assert.equal(ids.length, new Set(ids).size, `duplicate ids in ${name}`);
    });
    it("every item has an id and name/label", () => {
      for (const item of items) {
        assert.ok(item.id, `missing id in ${name}`);
        assert.ok((item as any).name || (item as any).label, `missing name/label in ${name}`);
      }
    });
  });
}

/* ------------------------------------------------------------------ */
/*  DECOR                                                              */
/* ------------------------------------------------------------------ */
describe("DECOR", () => {
  it("has tapes, corners, papers", () => {
    assert.ok(DECOR.tapes.length > 0);
    assert.ok(DECOR.corners.length > 0);
    assert.ok(DECOR.papers.length > 0);
  });
  it("tape ids are unique", () => {
    const ids = DECOR.tapes.map(t => t.id);
    assert.equal(ids.length, new Set(ids).size);
  });
});

/* ------------------------------------------------------------------ */
/*  STICKER_GROUPS                                                     */
/* ------------------------------------------------------------------ */
describe("STICKER_GROUPS", () => {
  it("each group has items", () => {
    for (const g of STICKER_GROUPS) {
      assert.ok(g.items.length > 0, `${g.id} has no items`);
    }
  });
});

/* ------------------------------------------------------------------ */
/*  GREETING_STARTERS                                                  */
/* ------------------------------------------------------------------ */
describe("GREETING_STARTERS", () => {
  it("has an entry for every occasion", () => {
    for (const o of OCCASIONS) {
      assert.ok(GREETING_STARTERS[o.id], `missing greeting starters for ${o.id}`);
      assert.ok(GREETING_STARTERS[o.id].length > 0, `empty starters for ${o.id}`);
    }
  });
  it("each starter has eyebrow, headline, subtitle", () => {
    for (const [id, starters] of Object.entries(GREETING_STARTERS)) {
      for (const s of starters) {
        assert.ok(s.eyebrow, `missing eyebrow in ${id}`);
        assert.ok(s.headline, `missing headline in ${id}`);
        assert.ok(s.subtitle, `missing subtitle in ${id}`);
      }
    }
  });
});

/* ------------------------------------------------------------------ */
/*  Prompt/idea arrays                                                 */
/* ------------------------------------------------------------------ */
describe("prompt arrays", () => {
  it("LETTER_PROMPTS is non-empty", () => assert.ok(LETTER_PROMPTS.length > 0));
  it("MEMORY_PROMPTS is non-empty", () => assert.ok(MEMORY_PROMPTS.length > 0));
  it("GIFT_IDEAS is non-empty", () => assert.ok(GIFT_IDEAS.length > 0));
});

/* ------------------------------------------------------------------ */
/*  THEMES colour format                                               */
/* ------------------------------------------------------------------ */
describe("THEMES colours", () => {
  const hex = /^#[0-9a-f]{6}$/i;
  for (const t of THEMES) {
    it(`${t.id} has valid hex colours`, () => {
      assert.match(t.accent, hex, `bad accent in ${t.id}`);
      assert.match(t.ink, hex, `bad ink in ${t.id}`);
      assert.match(t.paper, hex, `bad paper in ${t.id}`);
    });
  }
  it("at least one dark theme exists", () => {
    assert.ok(THEMES.some(t => t.dark));
  });
});

/* ------------------------------------------------------------------ */
/*  lookEffects / frameStyle helpers                                   */
/* ------------------------------------------------------------------ */
describe("lookEffects", () => {
  it("returns effects for a known look", () => {
    const fx = lookEffects("golden");
    assert.ok(fx.length > 0);
  });
  it("returns empty for 'original'", () => {
    assert.deepEqual(lookEffects("original"), []);
  });
  it("returns empty for undefined", () => {
    assert.deepEqual(lookEffects(undefined), []);
  });
  it("returns empty for unknown look", () => {
    assert.deepEqual(lookEffects("neon"), []);
  });
});

describe("frameStyle", () => {
  it("returns frame for a known id", () => {
    const f = frameStyle("polaroid");
    assert.equal(f.id, "polaroid");
    assert.ok(f.border);
  });
  it("returns first frame for undefined", () => {
    const f = frameStyle(undefined);
    assert.equal(f.id, FRAMES[0].id);
  });
  it("returns first frame for unknown id", () => {
    const f = frameStyle("unknown");
    assert.equal(f.id, FRAMES[0].id);
  });
  it("rounded frame has radius, no border", () => {
    const f = frameStyle("rounded");
    assert.ok(f.radius);
    assert.equal(f.border, undefined);
  });
});

