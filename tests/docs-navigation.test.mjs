import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("each docs navigation link points to exactly one heading", () => {
  const html = readFileSync("out/docs/index.html", "utf8");
  const headingIds = [...html.matchAll(/<h[23]\b[^>]*\bid="([^"]+)"/g)].map((match) => match[1]);
  const navigations = [...html.matchAll(/<nav aria-label="Guide sections">([\s\S]*?)<\/nav>/g)];

  assert.equal(navigations.length, 2);
  for (const [, navigation] of navigations) {
    const targets = [...navigation.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
    assert.ok(targets.length > 0);
    for (const target of targets) {
      assert.equal(headingIds.filter((id) => id === target).length, 1, target);
    }
  }
});
