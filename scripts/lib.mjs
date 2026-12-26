// Shared by sync.mjs, clawhub.mjs and the tests. Nothing runs on import.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

export const SITE = "https://www.apier.no";
export const SKILLS_PATH = "/.well-known/agent-skills/";
export const INDEX_URL = `${SITE}${SKILLS_PATH}index.json`;
export const CLAWHUB_HOMEPAGE = "https://www.apier.no/integrations";

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DIGEST = /^sha256:[0-9a-f]{64}$/;
const VERSION = /^\d+\.\d+\.\d+$/;

/** The skill's name, or an error when it cannot be a folder name. */
export function checkName(name) {
  if (typeof name !== "string" || name.length > 64 || !NAME.test(name)) {
    throw new Error(`Skill name not accepted: ${JSON.stringify(name)}`);
  }
  return name;
}

/** The absolute address of a skill file, accepted only under SKILLS_PATH on SITE. */
export function resolveSkillUrl(address) {
  if (typeof address !== "string") {
    throw new Error(`Address not accepted: ${JSON.stringify(address)}`);
  }
  const url = new URL(address, SITE);
  const plain = !url.username && !url.password && !url.search && !url.hash;
  // An encoded slash or dot could mean a different path to the server.
  const encoded = url.pathname.includes("%");
  if (url.origin !== SITE || !url.pathname.startsWith(SKILLS_PATH) || !plain || encoded) {
    throw new Error(`Address not accepted: ${JSON.stringify(address)}`);
  }
  return url.href;
}

/** The bytes, or an error when their SHA-256 is not the digest in the index. */
export function checkDigest(bytes, digest, label) {
  if (typeof digest !== "string" || !DIGEST.test(digest)) {
    throw new Error(`${label}: the index has no usable SHA-256 digest`);
  }
  const actual = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  if (actual !== digest) {
    throw new Error(`${label}: digest is ${actual}, the index says ${digest}`);
  }
  return bytes;
}

async function download(url, fetchImpl) {
  const response = await fetchImpl(url, {
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status !== 200) throw new Error(`${url} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

/** Every skill in the live index as { name, bytes }, all checked before any is returned. */
export async function fetchSkills(fetchImpl = fetch) {
  const index = JSON.parse((await download(INDEX_URL, fetchImpl)).toString("utf8"));
  if (!Array.isArray(index?.skills) || index.skills.length === 0) {
    throw new Error("The index lists no skills");
  }
  const entries = index.skills.map((entry) => ({
    name: checkName(entry?.name),
    url: resolveSkillUrl(entry.url),
    digest: entry.digest,
  }));
  if (new Set(entries.map((entry) => entry.name)).size !== entries.length) {
    throw new Error("The index lists a skill name twice");
  }
  return Promise.all(
    entries.map(async ({ name, url, digest }) => ({
      name,
      bytes: checkDigest(await download(url, fetchImpl), digest, name),
    })),
  );
}

/** Every file under a folder, as paths relative to it with forward slashes. */
export function listFiles(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).split(sep).join("/"))
    .sort();
}

/** What is wrong in the skills folder, one line per file. Empty when all is equal. */
export function compareSkills(folder, skills) {
  const files = listFiles(folder);
  const expected = new Map(skills.map(({ name, bytes }) => [`${name}/SKILL.md`, bytes]));
  const problems = [];
  for (const [path, bytes] of expected) {
    if (!files.includes(path)) problems.push(`missing: skills/${path}`);
    else if (!readFileSync(join(folder, path)).equals(bytes)) problems.push(`differs: skills/${path}`);
  }
  for (const path of files) {
    if (!expected.has(path)) problems.push(`extra: skills/${path}`);
  }
  return problems;
}

/**
 * Splits a SKILL.md into its front matter lines, fields and body.
 * It reads the form apier.no writes (one `key: value` per line, the value plain
 * or in double quotes) and throws on anything else.
 */
export function parseSkill(text) {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!match) throw new Error("No front matter");
  const fields = {};
  for (const line of match[1].split("\n")) {
    const pair = /^([a-z][a-z-]*): (.+)$/.exec(line);
    if (!pair) throw new Error(`Front matter line not understood: ${line}`);
    const [, key, raw] = pair;
    if (Object.hasOwn(fields, key)) throw new Error(`Front matter has ${key} twice`);
    if (raw.startsWith('"')) fields[key] = JSON.parse(raw);
    else if (/^[A-Za-z0-9]/.test(raw) && !/: | #|:$/.test(raw)) fields[key] = raw;
    else throw new Error(`Front matter value not understood: ${line}`);
  }
  return { frontMatter: match[1], fields, body: match[2] };
}

/**
 * The same skill with the two fields ClawHub reads: `version` at the top level
 * and `homepage` under `metadata.openclaw`.
 * https://docs.openclaw.ai/clawhub/skill-format.md
 */
export function toClawHub(text, version) {
  if (typeof version !== "string" || !VERSION.test(version)) {
    throw new Error(`Version not accepted: ${JSON.stringify(version)}`);
  }
  const { frontMatter, fields, body } = parseSkill(text);
  for (const key of ["version", "metadata"]) {
    if (Object.hasOwn(fields, key)) throw new Error(`The skill already has ${key}`);
  }
  return [
    "---",
    frontMatter,
    `version: ${version}`,
    "metadata:",
    "  openclaw:",
    `    homepage: ${CLAWHUB_HOMEPAGE}`,
    "---",
    body,
  ].join("\n");
}
