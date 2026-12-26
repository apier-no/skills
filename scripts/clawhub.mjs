// Writes dist/clawhub/<name>/SKILL.md: the skill with ClawHub's extra front matter.
// It publishes nothing. The version comes from package.json.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkName, toClawHub } from "./lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist", "clawhub");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const names = readdirSync(join(root, "skills")).map(checkName);
if (names.length === 0) throw new Error("skills/ is empty, run node scripts/sync.mjs first");

rmSync(out, { recursive: true, force: true });
for (const name of names) {
  const text = readFileSync(join(root, "skills", name, "SKILL.md"), "utf8");
  mkdirSync(join(out, name), { recursive: true });
  writeFileSync(join(out, name, "SKILL.md"), toClawHub(text, version));
  console.log(`wrote dist/clawhub/${name}/SKILL.md (version ${version})`);
}
