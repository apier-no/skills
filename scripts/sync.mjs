// Copies the skills from apier.no into skills/, byte for byte.
//   node scripts/sync.mjs          write the files
//   node scripts/sync.mjs --check  write nothing, fail when a file differs, is missing or is extra
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compareSkills, fetchSkills, INDEX_URL } from "./lib.mjs";

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== "--check")) {
  console.error("Usage: node scripts/sync.mjs [--check]");
  process.exit(2);
}

const folder = join(dirname(fileURLToPath(import.meta.url)), "..", "skills");
const skills = await fetchSkills();

if (args.length === 0) {
  for (const { name, bytes } of skills) {
    mkdirSync(join(folder, name), { recursive: true });
    writeFileSync(join(folder, name, "SKILL.md"), bytes);
    console.log(`wrote skills/${name}/SKILL.md (${bytes.length} bytes)`);
  }
}

// After a write, only an extra file can be left. It is reported and never deleted here.
const problems = compareSkills(folder, skills);
if (problems.length > 0) {
  console.error(problems.join("\n"));
  console.error(`skills/ is not equal to ${INDEX_URL}`);
  process.exitCode = 1;
} else {
  console.log(`${skills.length} skills equal ${INDEX_URL}`);
}
