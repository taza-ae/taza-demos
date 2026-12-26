"""The pages are complete, speak both languages, and call nobody but the base map."""
import json, os, re, unittest
from pathlib import Path

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
INLINE = ["atlas", "family", "bill", "weather", "owner"]
DEMOS = ["makani", "coastline", "metro", "sunlight", "movein", "cheques", "emirates", "atlas", "family", "bill", "weather", "owner"]
read = lambda *p: Path(ROOT, *p).read_text(encoding="utf-8")


class Pages(unittest.TestCase):
    def test_every_local_file_exists(self):
        for d in DEMOS:
            for ref in re.findall(r'(?:href|src)="([^"#:]+)"', read("demos", d, "index.html")):
                self.assertTrue(os.path.exists(os.path.join(ROOT, "dist", d, ref.split("?")[0])), f"{d}: {ref}")

    def test_both_languages_have_the_same_keys(self):
        for d in DEMOS:
            if d in INLINE:
                app = read("demos", d, "app.js")
                self.assertGreater(app.count("tr("), 15)
                self.assertRegex(app, r"[ء-ي]")
                self.assertIn('id="language"', read("demos", d, "index.html"))
                continue
            en, ar = read("demos", d, "words.js").split("\n  ar: {")
            keys = lambda s: set(re.findall(r"(?:^|[{,])\s*(\w+): [\"`\[({]", s, re.M)) - {"en", "ar", "words"}
            self.assertEqual(keys(en) ^ keys(ar), set(), d)

    def test_marked_text_has_words(self):
        for d in DEMOS:
            words = read("demos", d, "app.js" if d in INLINE else "words.js")
            for key in re.findall(r'data-(?:t|label)="(\w+)"', read("demos", d, "index.html")):
                self.assertRegex(words, rf"\b{key}:", f"{d}: {key}")

    def test_no_outside_calls(self):
        for d in DEMOS:
            for base, _, files in os.walk(os.path.join(ROOT, "demos", d)):
                if base.endswith("vendor"):
                    continue
                for f in files:
                    if f.endswith((".js", ".css")):
                        text = read(base, f)
                        for bad in ("document.cookie", "localStorage", "sessionStorage", "sendBeacon", "geolocation"):
                            self.assertNotIn(bad, text, f)
                        text = re.sub(r"""(?:href=\\?["']|A\(")https?://[^"']+""", "", text)   # links are fine
                        for host in re.findall(r"https?://([^/\"'`\s]+)", text):
                            self.assertTrue(d == "makani" and host == "tiles.openfreemap.org", f"{d}/{f}: {host}")


class Data(unittest.TestCase):
    def test_metro(self):
        s = json.loads(read("demos", "metro", "data", "metro.json"))["stations"]
        opened = [x for x in s if x.get("open")]
        self.assertEqual(len([x for x in opened if x["mode"] == "metro"]), 53)
        self.assertEqual(len([x for x in opened if x["mode"] == "tram"]), 11)
        self.assertEqual(len([x for x in opened if x["open"] <= "2009-12-31"]), 10)
        top = max((x for x in s if x.get("y", {}).get("2025")), key=lambda x: x["y"]["2025"][0])
        self.assertEqual((top["en"], top["y"]["2025"][0]), ("BurJuman", 66087))
        for x in s:
            self.assertTrue(x["en"] and x["ar"])

    def test_metro_months_are_whole(self):
        """December 2023 once stood at a third at 23 stations, cut off in the source. January 2024 is the yardstick."""
        s = json.loads(read("demos", "metro", "data", "metro.json"))["stations"]
        dec, jan = 5 * 12 + 11, 6 * 12
        pairs = [(x["id"], x["m"][dec], x["m"][jan]) for x in s if x["mode"] == "metro" and x.get("open")]
        self.assertEqual(len(pairs), 53)
        for name, a, b in pairs:
            self.assertGreater(a, 0.7 * b, name)

    def test_coastline_zones_have_a_place_and_a_name(self):
        meta = json.loads(read("demos", "coastline", "data", "coast.json"))
        app, (en, ar) = read("demos", "coastline", "app.js"), read("demos", "coastline", "words.js").split("\n  ar: {")
        self.assertIn("naia-island", meta["zones"])
        self.assertEqual(set(meta["zones"]) | {"all"}, set(meta["series"]))
        listed = app.split("const ZONES = {")[1].split("\n};")[0]
        for z in meta["zones"]:
            for text in (listed, en, ar):
                self.assertRegex(text, rf'"?{z}"?: ', z)

    def test_coastline_unpacks(self):
        meta = json.loads(read("demos", "coastline", "data", "coast.json"))
        raw = Path(ROOT, "demos", "coastline", "data", "coast.bin").read_bytes()
        self.assertLess(len(raw), 260_000)
        self.assertEqual((meta["width"], meta["height"]), (5514, 4953))


if __name__ == "__main__":
    unittest.main()
