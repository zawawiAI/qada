import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.resolve(root, "../Qada/Assets.xcassets/AppIcon.appiconset/AppIcon.png");
const dir = path.join(root, "icons");
const sizes = {
  "apple-touch-icon.png": 180,
  "icon-192.png": 192,
  "icon-512.png": 512,
  "icon-maskable-192.png": 192,
  "icon-maskable-512.png": 512,
};

for (const [name, size] of Object.entries(sizes)) {
  execFileSync("sips", ["-z", String(size), String(size), source, "--out", path.join(dir, name)], {
    stdio: "inherit",
  });
}
