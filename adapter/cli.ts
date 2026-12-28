#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Kenneth E. Sweet Jr.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { GOVERNOR_MODES, MODE_MEANING, governorFile, isLooser, readGovernor, writeGovernor, type GovernorMode } from './governor.js';
import { createAgentFirmware, RUNTIME } from './sdk.js';
import { serveStdio } from './mcp.js';

const HELP = `agentfirmware ${RUNTIME.version}

  agentfirmware run "<task>" [--goal <tag>] [--context <file.json>]   run one job, print the receipt as JSON
  agentfirmware mcp                                                   serve one tool (firmware_execute) on stdio
  agentfirmware inventory [--json]                                    list what is installed
  agentfirmware mode [allow|safe|deny]                                show or change what may run
  agentfirmware verify                                                check this installation against SHA256SUMS
  agentfirmware --version | --help

Exit codes: 0 completed, 2 stopped without a result, 1 usage or installation error.
Runs locally. No account, no model call, no network access.
`;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function main(argv: readonly string[]): Promise<number> {
  const [command, ...rest] = argv;
  if (!command || command === '--help' || command === '-h') { process.stdout.write(HELP); return command ? 0 : 1; }
  if (command === '--version' || command === '-v') { process.stdout.write(RUNTIME.version + '\n'); return 0; }
  if (command === 'mcp') { if (rest.length) return usage(); await serveStdio(); return -1; }
  if (command === 'verify') return rest.length ? usage() : verify();
  if (command === 'mode') return rest.length > 1 ? usage() : mode(rest[0]);
  if (command === 'inventory') {
    const list = createAgentFirmware().inventory();
    if (rest.length === 1 && rest[0] === '--json') process.stdout.write(JSON.stringify(list) + '\n');
    else if (rest.length === 0) process.stdout.write(list.map(c => `${c.id}\t${c.risk}\t${c.description}`).join('\n') + `\n${list.length} installed\n`);
    else return usage();
    return 0;
  }
  if (command === 'run') {
    let task: string | undefined, goal: string | undefined, context: Record<string, unknown> | undefined;
    for (let i = 0; i < rest.length; i++) {
      const arg = rest[i]!;
      if (arg === '--goal' && rest[i + 1] !== undefined && goal === undefined) goal = rest[++i];
      else if (arg === '--context' && rest[i + 1] !== undefined && context === undefined) {
        let parsed: unknown;
        try { parsed = JSON.parse(readFileSync(rest[++i]!, 'utf8')); } catch { process.stderr.write('The context file could not be read as JSON.\n'); return 1; }
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) { process.stderr.write('The context file must hold one JSON object.\n'); return 1; }
        context = parsed as Record<string, unknown>;
      } else if (!arg.startsWith('--') && task === undefined) task = arg;
      else return usage();
    }
    if (task === undefined) return usage();
    const result = await createAgentFirmware().execute({ task, ...(goal !== undefined ? { goal } : {}), ...(context ? { context } : {}) });
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    return result.ok ? 0 : 2;
  }
  return usage();
}
function usage(): number { process.stderr.write(HELP); return 1; }
/**
 * Shows or changes the Governor. Turning it down works from anywhere. Turning it up needs a person at a terminal, so an agent
 * that can only run commands cannot quietly undo a Deny. It is a guard rail, not a lock: whoever can write the file can change it.
 */
async function mode(wanted: string | undefined): Promise<number> {
  const now = readGovernor();
  if (wanted === undefined) {
    process.stdout.write(`${now.mode}\n${now.basis === 'unread' ? 'The setting could not be read, so it counts as deny.' : MODE_MEANING[now.mode]}\n${governorFile() ?? 'AGENTFIRMWARE_HOME must be a full path.'}${now.basis === 'default' ? ' (not set yet)' : ''}\n`);
    return 0;
  }
  if (!GOVERNOR_MODES.includes(wanted as GovernorMode)) return usage();
  const next = wanted as GovernorMode;
  if (isLooser(next, now.mode)) {
    if (!process.stdin.isTTY || !process.stdout.isTTY) { process.stderr.write(`Changing ${now.mode} to ${next} allows more to run, so it needs a person at a terminal. Nothing was changed.\n`); return 1; }
    const ask = createInterface({ input: process.stdin, output: process.stdout });
    const typed = (await ask.question(`Change ${now.mode} to ${next}? ${MODE_MEANING[next]}\nType ${next} to confirm: `)).trim().toLowerCase();
    ask.close();
    if (typed !== next) { process.stderr.write('Nothing was changed.\n'); return 1; }
  }
  if (!writeGovernor(next)) { process.stderr.write('The setting could not be saved. Nothing was changed.\n'); return 1; }
  process.stdout.write(`${next}\n${MODE_MEANING[next]}\n`);
  return 0;
}
/** Re-hashes every file SHA256SUMS lists. A changed or missing file fails; nothing is repaired. */
function verify(): number {
  let lines: string[];
  try { lines = readFileSync(join(root, 'SHA256SUMS'), 'utf8').split('\n').filter(Boolean); } catch { process.stderr.write('SHA256SUMS is missing.\n'); return 1; }
  let bad = 0;
  for (const line of lines) {
    const m = /^([0-9a-f]{64})  (.+)$/.exec(line);
    let got = 'missing';
    if (m) { try { got = createHash('sha256').update(readFileSync(join(root, m[2]!))).digest('hex'); } catch { /* missing */ } }
    if (!m || got !== m[1]) { bad++; process.stdout.write(`FAIL  ${m ? m[2] : line}\n`); } else process.stdout.write(`ok    ${m[2]}\n`);
  }
  process.stdout.write(bad ? `${bad} of ${lines.length} files differ.\n` : `${lines.length} files verified.\n`);
  return bad ? 1 : 0;
}

main(process.argv.slice(2)).then(code => { if (code >= 0) process.exitCode = code; }, () => { process.stderr.write('AgentFirmware could not start.\n'); process.exitCode = 1; });
