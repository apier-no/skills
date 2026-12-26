// The files in this repository. No network.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { listFiles, parseSkill, toClawHub } from "../scripts/lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const paths = listFiles(join(root, "skills"));
const skills = paths.map((path) => ({ folder: path.split("/")[0], text: read(`skills/${path}`) }));

test("skills/ holds one SKILL.md per folder and nothing else", () => {
  assert.ok(paths.length > 0);
  for (const path of paths) assert.match(path, /^[^/]+\/SKILL\.md$/);
});

for (const { folder, text } of skills) {
  test(`${folder}: name and description are within the specification's limits`, () => {
    const { name, description } = parseSkill(text).fields;
    assert.equal(name, folder);
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(name.length <= 64);
    assert.ok(description.trim().length > 0);
    assert.ok(description.length <= 1024);
  });

  test(`${folder}: every link is https`, () => {
    const schemes = [...text.matchAll(/\b([a-z][a-z0-9+.-]*):\/\//gi)].map((m) => m[1]);
    assert.ok(schemes.length > 0);
    for (const scheme of schemes) assert.equal(scheme, "https");
    for (const [, target] of text.matchAll(/\]\(([^)]*)\)/g)) assert.match(target, /^https:\/\//);
  });

  test(`${folder}: the ClawHub copy adds a version and a homepage, and keeps the body`, () => {
    const { version } = JSON.parse(read("package.json"));
    const { frontMatter, body } = parseSkill(text);
    assert.equal(
      toClawHub(text, version),
      `---\n${frontMatter}\nversion: ${version}\nmetadata:\n  openclaw:\n    homepage: https://www.apier.no/integrations\n---\n${body}`,
    );
  });
}

test("README links are https or name a file here, and it names every skill", () => {
  const readme = read("README.md");
  assert.doesNotMatch(readme, /\bhttp:\/\//);
  for (const [, target] of readme.matchAll(/\]\(([^)]*)\)/g)) {
    assert.ok(target.startsWith("https://") || existsSync(join(root, target)), target);
  }
  for (const { folder } of skills) assert.ok(readme.includes(`skills/${folder}`), folder);
});

test("every action in the workflow is pinned to a full commit SHA", () => {
  const uses = [...read(".github/workflows/check.yml").matchAll(/uses:\s*(\S+)/g)].map((m) => m[1]);
  assert.ok(uses.length > 0);
  for (const action of uses) assert.match(action, /@[0-9a-f]{40}$/);
});
