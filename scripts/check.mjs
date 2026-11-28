#!/usr/bin/env node
// Checks manifest consistency and basic skill-frontmatter constraints. It is not a schema validator or a secret
// scanner: CI also runs `claude plugin validate --strict`.
// No dependencies: run `node scripts/check.mjs` from anywhere. Exits 1 and lists every problem it finds.
import { existsSync, readFileSync, readdirSync, statSync, lstatSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const fail = (message) => problems.push(message);

function json(path) {
  try {
    return JSON.parse(readFileSync(join(root, path), 'utf8'));
  } catch (error) {
    fail(`${path}: ${error.message}`);
    return {};
  }
}

const MCP_URL = 'https://mcp.spring.tech/mcp';
const claude = json('.claude-plugin/plugin.json');
const claudeMarket = json('.claude-plugin/marketplace.json');
const codex = json('.codex-plugin/plugin.json');
const codexMarket = json('.agents/plugins/marketplace.json');
const cursor = json('.cursor-plugin/plugin.json');
const gemini = json('gemini-extension.json');
const claudeEntry = (claudeMarket.plugins ?? []).find((p) => p.name === 'spring') ?? {};
const codexEntry = (codexMarket.plugins ?? []).find((p) => p.name === 'spring') ?? {};

// One name, one version, one description everywhere.
const manifests = {
  '.claude-plugin/plugin.json': claude,
  '.claude-plugin/marketplace.json plugins[spring]': claudeEntry,
  '.codex-plugin/plugin.json': codex,
  '.cursor-plugin/plugin.json': cursor,
  'gemini-extension.json': gemini,
};
const version = claude.version;
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) fail(`.claude-plugin/plugin.json: version "${version}" is not SemVer`);
for (const [path, m] of Object.entries(manifests)) {
  if (m.name !== 'spring') fail(`${path}: name is "${m.name}", expected "spring"`);
  if (m.version !== version) fail(`${path}: version ${m.version} differs from .claude-plugin/plugin.json ${version}`);
  if (m.description !== claude.description) fail(`${path}: description differs from .claude-plugin/plugin.json`);
}
if (!codexEntry.name) fail('.agents/plugins/marketplace.json: no plugin named "spring"');
if (!existsSync(join(root, 'CHANGELOG.md'))) fail('CHANGELOG.md: missing');
else if (!readFileSync(join(root, 'CHANGELOG.md'), 'utf8').includes(`## [${version}]`)) fail(`CHANGELOG.md: no "## [${version}]" section`);

// Every relative path a manifest names is present, stays inside the repo and exists.
// Cursor's logo is the one path its examples write without "./"; every other manifest path needs it.
function checkPath(owner, value, { bare = false } = {}) {
  if (typeof value !== 'string' || !value) return fail(`${owner}: required path is missing or not a string`);
  if (!bare && !value.startsWith('./')) fail(`${owner}: path "${value}" must start with ./`);
  if (value.includes('..')) fail(`${owner}: path "${value}" must not contain ..`);
  if (!existsSync(join(root, value))) fail(`${owner}: path "${value}" does not exist`);
}
checkPath('.claude-plugin/marketplace.json source', claudeEntry.source);
checkPath('.agents/plugins/marketplace.json source.path', codexEntry.source?.path);
checkPath('.claude-plugin/plugin.json icon', claude.icon);
for (const key of ['skills', 'mcpServers']) {
  checkPath(`.codex-plugin/plugin.json ${key}`, codex[key]);
  checkPath(`.cursor-plugin/plugin.json ${key}`, cursor[key]);
}
for (const key of ['logo', 'composerIcon']) checkPath(`.codex-plugin/plugin.json interface.${key}`, codex.interface?.[key]);
checkPath('.cursor-plugin/plugin.json logo', cursor.logo, { bare: true });
checkPath('gemini-extension.json contextFileName', gemini.contextFileName, { bare: true });

// One MCP endpoint, declared the way each host expects. OAuth only: no credential-shaped keys such as headers,
// tokens or secrets. This is a sanity check on these files, not a secret scan.
const CREDENTIAL_KEY = /secret|token|password|authori[sz]ation|api[-_]?key|^headers$|^env$/i;
function credentialKeys(value, at = '') {
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) => [...(CREDENTIAL_KEY.test(k) ? [`${at}${k}`] : []), ...credentialKeys(v, `${at}${k}.`)]);
}
function checkServers(path, servers, urlKey, extra = () => {}) {
  const spring = servers?.spring;
  if (!spring) return fail(`${path}: no "spring" server`);
  if (Object.keys(servers).length !== 1) fail(`${path}: only the "spring" server belongs here`);
  if (spring[urlKey] !== MCP_URL) fail(`${path}: ${urlKey} must be ${MCP_URL}`);
  for (const key of credentialKeys(spring)) fail(`${path}: "${key}" looks like a credential; use OAuth only`);
  extra(spring);
}
const httpType = (path) => (spring) => { if (spring.type !== 'http') fail(`${path}: type must be "http"`); };
for (const path of ['.mcp.json', codex.mcpServers, cursor.mcpServers]) {
  if (typeof path === 'string') checkServers(path, json(path).mcpServers, 'url', httpType(path));
}
checkServers('gemini-extension.json', gemini.mcpServers, 'httpUrl', (spring) => {
  if (spring.oauth?.enabled !== true) fail('gemini-extension.json: mcpServers.spring.oauth.enabled must be true');
});

// Skills: basic Agent Skills (agentskills.io) frontmatter rules. The parser reads only what these files use:
// top-level `key: value` lines with plain, single- or double-quoted values, plus an indented `metadata` map.
function frontmatter(path, block) {
  const fields = {};
  let mapKey = null;
  for (const line of block.split('\n')) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    if (/^\s/.test(line)) {
      if (mapKey === 'metadata' && /^\s+[\w.-]+:\s/.test(line)) continue;
      fail(`${path}: indented frontmatter line "${line.trim()}" is not supported here (only a metadata map is)`);
      continue;
    }
    const kv = line.match(/^([A-Za-z-]+):(?:\s+(.*))?$/);
    if (!kv) { fail(`${path}: frontmatter line "${line}" is not "key: value"`); continue; }
    const [, key, raw = ''] = kv;
    if (key in fields) fail(`${path}: frontmatter key "${key}" appears twice`);
    mapKey = raw ? null : key;
    fields[key] = scalar(path, key, raw.trim());
  }
  return fields;
}
function scalar(path, key, raw) {
  if (raw.startsWith('"')) {
    try { return JSON.parse(raw); } catch { fail(`${path}: ${key} is not a valid double-quoted string`); return ''; }
  }
  if (raw.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(raw)) { fail(`${path}: ${key} is not a valid single-quoted string`); return ''; }
    return raw.slice(1, -1).replace(/''/g, "'");
  }
  if (/^[|>&*!%@`{[]/.test(raw)) fail(`${path}: ${key} starts with "${raw[0]}"; quote the value`);
  if (/:\s|\s#/.test(raw)) fail(`${path}: ${key} contains ": " or " #"; quote the value so YAML reads it as one string`);
  return raw;
}

const ALLOWED_KEYS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);
const skillsDir = join(root, 'skills');
const skills = readdirSync(skillsDir).filter((d) => statSync(join(skillsDir, d)).isDirectory());
if (skills.length === 0) fail('skills/: no skills');
for (const dir of skills) {
  const path = join('skills', dir, 'SKILL.md');
  if (lstatSync(join(skillsDir, dir)).isSymbolicLink()) fail(`skills/${dir}: must be a real directory, not a symlink`);
  if (!existsSync(join(root, path))) { fail(`${path}: missing`); continue; }
  const text = readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) { fail(`${path}: no YAML frontmatter`); continue; }
  const fields = frontmatter(path, match[1]);
  for (const key of Object.keys(fields)) if (!ALLOWED_KEYS.has(key)) fail(`${path}: frontmatter key "${key}" is not in the Agent Skills spec`);
  if (fields.name !== dir) fail(`${path}: name "${fields.name}" must equal the directory name "${dir}"`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fields.name ?? '') || fields.name.length > 64) fail(`${path}: name must be lowercase words joined by single hyphens, at most 64 characters`);
  if (!fields.description) fail(`${path}: description is required`);
  else if (fields.description.length > 1024) fail(`${path}: description is ${fields.description.length} characters (max 1024)`);
  if (fields.compatibility !== undefined && (!fields.compatibility || fields.compatibility.length > 500)) fail(`${path}: compatibility must be 1 to 500 characters`);
  if (text.split('\n').length > 500) fail(`${path}: keep SKILL.md under 500 lines`);
}

if (problems.length) {
  console.error(`check failed:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`check passed: version ${version}, ${skills.length} skills, ${Object.keys(manifests).length} manifests in sync`);
