import fs from "node:fs";
import path from "node:path";

const dir = path.resolve("dist-electron");
if (fs.existsSync(path.join(dir, "main.js"))) {
  fs.renameSync(path.join(dir, "main.js"), path.join(dir, "main.cjs"));
}
if (fs.existsSync(path.join(dir, "preload.js"))) {
  fs.renameSync(path.join(dir, "preload.js"), path.join(dir, "preload.cjs"));
}
