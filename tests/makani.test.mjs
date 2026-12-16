import test from "node:test";
import assert from "node:assert/strict";
import { decode, encode } from "../demos/makani/vendor/makani.js";

test("a number gives its place, and the place gives the number", () => {
  const p = decode("30032 95320");
  assert.ok(Math.abs(p.lat - 25.264637) < 2e-5 && Math.abs(p.lon - 55.312168) < 2e-5);
  assert.equal(encode(p.lat, p.lon), "30032 95320");
});
test("Arabic digits are read", () => assert.equal(decode("٣٠٠٣٢ ٩٥٣٢٠").lat, decode("3003295320").lat));
test("an ambiguous number gives two places 100 km apart", () => {
  const { candidates } = decode("11054 43089");
  assert.equal(candidates.length, 2);
  assert.deepEqual(candidates.map((c) => encode(c.lat, c.lon)), ["11054 43089", "11054 43089"]);
});
test("numbers outside Dubai are refused", () => assert.throws(() => decode("50000 20000")));
