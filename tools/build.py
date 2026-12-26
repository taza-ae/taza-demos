#!/usr/bin/env python3
"""Copy each demo with the shared files into dist/<name>/: plain static files, ready for a Space or any web host."""
import os, shutil
HERE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DEMOS = ["makani", "coastline", "metro", "sunlight", "movein", "cheques", "emirates", "atlas", "family", "bill", "weather", "owner"]


def main():
    for name in DEMOS:
        src, out = os.path.join(HERE, "demos", name), os.path.join(HERE, "dist", name)
        if not os.path.exists(os.path.join(src, "index.html")):
            continue
        shutil.copytree(src, out, dirs_exist_ok=True)
        shutil.copytree(os.path.join(HERE, "shared"), os.path.join(out, "shared"), dirs_exist_ok=True)
        size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs)
        print(f"{name}: {size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
