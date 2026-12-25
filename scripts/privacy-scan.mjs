// Automated privacy and security scanner for FontFoundry.
// Scans all git-tracked files for secrets, tokens, private paths, or usernames.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const currentUsername = os.userInfo().username;
const skipExtensions = new Set(['.png', '.jpg', '.jpeg', '.ico', '.webp', '.woff', '.woff2', '.ttf', '.otf', '.exe']);

const trackedOutput = execFileSync('git', ['ls-files'], { encoding: 'utf8' });
const files = trackedOutput.split(/\r?\n/).filter(Boolean);

const rules = [
  { name: 'GitHub PAT', regex: /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/g },
  { name: 'OpenAI / Generic API key', regex: /\bsk-[A-Za-z0-9]{20,}\b/g },
  { name: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'Private Key Block', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { name: 'Hardcoded password assignment', regex: /\bpassword\s*[:=]\s*['"][^'"]{6,}['"]/gi },
  { name: 'Local Windows user path', regex: /[a-zA-Z]:\\\\Users\\\\(?!(?:exampleuser|alice|user|yourname)\b)[A-Za-z0-9._-]+/gi },
  { name: 'Local Windows single-slash user path', regex: /[a-zA-Z]:\\Users\\(?!(?:exampleuser|alice|user|yourname)\b)[A-Za-z0-9._-]+/gi },
  { name: 'Local macOS user path', regex: /\/Users\/(?!(?:exampleuser|alice|user|yourname)\b)[A-Za-z0-9._-]+/g },
  { name: 'Local Linux home path', regex: /\/home\/(?!(?:exampleuser|alice|user|yourname|runner)\b)[A-Za-z0-9._-]+/g },
];

const findings = [];

for (const relPath of files) {
  const lower = relPath.toLowerCase();
  if (lower.endsWith('.sqlite') || lower.endsWith('.db') || lower.endsWith('.env')) {
    findings.push({ file: relPath, rule: 'Forbidden sensitive/database file tracked in git', line: 0 });
    continue;
  }
  const ext = path.extname(lower);
  if (skipExtensions.has(ext)) continue;
  if (relPath === 'scripts/privacy-scan.mjs') continue;

  let content;
  try {
    content = fs.readFileSync(relPath, 'utf8');
  } catch {
    continue;
  }

  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of rules) {
      rule.regex.lastIndex = 0;
      if (rule.regex.test(line)) {
        findings.push({ file: relPath, rule: rule.name, line: i + 1, sample: line.trim().slice(0, 120) });
      }
    }
    if (currentUsername && currentUsername.length >= 4 && currentUsername !== 'runner') {
      const userRegex = new RegExp(`(?:Users|home)[\\\\/]${currentUsername}(?:[\\\\/]|$)`, 'i');
      if (userRegex.test(line)) {
        findings.push({ file: relPath, rule: 'Current OS username path leak', line: i + 1, sample: line.trim().slice(0, 120) });
      }
    }
  }
}

if (findings.length > 0) {
  console.error('PRIVACY SCAN FAILED — findings detected:');
  for (const f of findings) {
    console.error(`  [${f.rule}] ${f.file}:${f.line} ${f.sample ?? ''}`);
  }
  process.exit(1);
}

console.log(`Privacy & security scan passed across ${files.length} tracked files (0 issues).`);
