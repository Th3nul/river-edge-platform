import assert from "node:assert/strict";
import test from "node:test";
import { palette } from "@river-edge/design-tokens";

test("native palette and CSS entry points are public, implementation paths are private", () => {
  assert.match(import.meta.resolve("@river-edge/design-tokens/palette.css"), /palette\.css$/);
  assert.throws(() => import.meta.resolve("@river-edge/design-tokens/index.ts"), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" });
  assert.equal(palette.forest, "#163D35");
  for (const color of Object.values(palette)) assert.match(color, /^#[0-9A-F]{6}$/);
});

test("shared text colors maintain normal-text contrast on light surfaces", () => {
  function luminance(hex) {
    return hex.slice(1).match(/../g).reduce((sum, pair, i) => {
      const channel = parseInt(pair, 16) / 255;
      const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      return sum + linear * [0.2126, 0.7152, 0.0722][i];
    }, 0);
  }
  for (const bg of [palette.canvas, palette.white, palette.mist]) {
    for (const fg of [palette.ink, palette.slate, palette.forest, palette.river]) {
      assert.ok((luminance(bg) + 0.05) / (luminance(fg) + 0.05) >= 4.5);
    }
  }
});
