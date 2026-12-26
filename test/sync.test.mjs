// What sync accepts and rejects. A fake fetch stands in for the site, so no network.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  checkName,
  compareSkills,
  fetchSkills,
  INDEX_URL,
  parseSkill,
  resolveSkillUrl,
  toClawHub,
} from "../scripts/lib.mjs";

const TEXT = '---\nname: a-skill\ndescription: "Does: a thing"\n---\n\n# A skill\n';
const sha = (text) => `sha256:${createHash("sha256").update(text).digest("hex")}`;
const PATH = "/.well-known/agent-skills/a-skill/SKILL.md";
const entry = (changes = {}) => ({ name: "a-skill", url: PATH, digest: sha(TEXT), ...changes });

/** Serves an index with these entries, and TEXT at every other address. */
function site(entries, requested = []) {
  return async (url, options) => {
    requested.push(url);
    assert.equal(options.redirect, "error");
    return new Response(url === INDEX_URL ? JSON.stringify({ skills: entries }) : TEXT);
  };
}

test("a skill with the right digest comes back byte for byte", async () => {
  const requested = [];
  const skills = await fetchSkills(site([entry()], requested));
  assert.deepEqual(skills, [{ name: "a-skill", bytes: Buffer.from(TEXT) }]);
  assert.deepEqual(requested, [INDEX_URL, `https://www.apier.no${PATH}`]);
});

test("a wrong, missing or malformed digest is rejected", async () => {
  for (const digest of [sha(`${TEXT} `), undefined, "", sha(TEXT).slice(7), "md5:abc"]) {
    await assert.rejects(fetchSkills(site([entry({ digest })])), /digest/i, String(digest));
  }
});

test("an address outside apier.no's skills path is rejected before it is requested", async () => {
  const outside = [
    `https://example.com${PATH}`,
    `//example.com${PATH}`,
    `https://www.apier.no.example.com${PATH}`,
    `https://www.apier.no@example.com${PATH}`,
    `https://apier.no${PATH}`,
    `http://www.apier.no${PATH}`,
    `https://www.apier.no:8443${PATH}`,
    "/.well-known/agent-skills/../../api/SKILL.md",
    "/.well-known/agent-skills/%2e%2e/SKILL.md",
    "/.well-known/agent-skills/..%2fSKILL.md",
    "/docs/mcp",
    `${PATH}?next=1`,
    undefined,
  ];
  for (const url of outside) {
    const requested = [];
    await assert.rejects(fetchSkills(site([entry({ url })], requested)), /Address not accepted/, url);
    assert.deepEqual(requested, [INDEX_URL], url);
  }
  assert.equal(resolveSkillUrl(PATH), `https://www.apier.no${PATH}`);
});

test("a name that is not lowercase letters, digits and hyphens is rejected", async () => {
  for (const name of ["", "..", "../a", "a/b", "a\\b", "A-skill", "a--b", "-a", "a-", "a".repeat(65), undefined]) {
    assert.throws(() => checkName(name), /name not accepted/, String(name));
    await assert.rejects(fetchSkills(site([entry({ name })])), /name not accepted/);
  }
});

test("an empty index, a repeated name and an error status are rejected", async () => {
  await assert.rejects(fetchSkills(site([])), /no skills/);
  await assert.rejects(fetchSkills(site([entry(), entry()])), /twice/);
  await assert.rejects(fetchSkills(async () => new Response("", { status: 503 })), /answered 503/);
});

test("the comparison names a file that differs, is missing or is extra", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "apier-skills-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const skills = [{ name: "a-skill", bytes: Buffer.from(TEXT) }];
  const file = join(folder, "a-skill", "SKILL.md");

  assert.deepEqual(compareSkills(folder, skills), ["missing: skills/a-skill/SKILL.md"]);
  mkdirSync(join(folder, "a-skill"));
  writeFileSync(file, TEXT);
  assert.deepEqual(compareSkills(folder, skills), []);
  writeFileSync(file, TEXT.replaceAll("\n", "\r\n"));
  assert.deepEqual(compareSkills(folder, skills), ["differs: skills/a-skill/SKILL.md"]);
  writeFileSync(file, TEXT);
  writeFileSync(join(folder, "a-skill", "notes.md"), "");
  assert.deepEqual(compareSkills(folder, skills), ["extra: skills/a-skill/notes.md"]);
});

test("front matter that cannot be read is an error", () => {
  assert.deepEqual(parseSkill(TEXT).fields, { name: "a-skill", description: "Does: a thing" });
  for (const text of ["# no front matter\n", "---\nname: a\n", "---\nname: a: b\n---\n", "---\nname: a\nname: b\n---\n"]) {
    assert.throws(() => parseSkill(text));
  }
});

test("a ClawHub copy needs a version, and refuses a skill that already has one", () => {
  assert.throws(() => toClawHub(TEXT, undefined), /Version not accepted/);
  assert.throws(() => toClawHub(TEXT.replace("---\n\n", "version: 1.0.0\n---\n\n"), "1.0.0"), /already has version/);
});
