// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Kenneth E. Sweet Jr.
/**
 * The local Governor: one setting, allow, safe or deny, kept in a small file on this machine and read before every request.
 * It only ever takes away. A setting that is there but cannot be read counts as deny. No tool or request can change it.
 */
import { closeSync, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';

export const GOVERNOR_CONTRACT = 'AGENTFIRMWARE-GOVERNOR-MODE/1';
/** From most to least permissive. */
export const GOVERNOR_MODES = ['allow', 'safe', 'deny'] as const;
export type GovernorMode = (typeof GOVERNOR_MODES)[number];
export const MODE_MEANING: Readonly<Record<GovernorMode, string>> = Object.freeze({
  allow: 'Everything this package can run may run. Today that is the same as safe: nothing in it reaches the network or changes anything.',
  safe: 'It can look at what you give it and work things out. It cannot change anything.',
  deny: 'Nothing runs, from any agent, script or command.',
});
/** `default`: no setting has been saved, so safe applies. `unread`: one is there but could not be read, so deny applies. */
export interface GovernorReading { readonly mode: GovernorMode; readonly basis: 'stored' | 'default' | 'unread' }

/** Where the setting is kept, or null when AGENTFIRMWARE_HOME is set to something that is not a full path. */
export function governorFile(): string | null {
  const home = process.env['AGENTFIRMWARE_HOME'];
  if (home !== undefined && !isAbsolute(home)) return null;
  return join(home ?? join(homedir(), '.agentfirmware'), 'governor.json');
}
const UNREAD: GovernorReading = Object.freeze({ mode: 'deny', basis: 'unread' });

export function readGovernor(): GovernorReading {
  let handle: number | undefined;
  try {
    const file = governorFile();
    if (file === null) return UNREAD;
    try { handle = openSync(file, 'r'); } catch (error) { return (error as NodeJS.ErrnoException).code === 'ENOENT' && lstatSync(file, { throwIfNoEntry: false }) === undefined ? { mode: 'safe', basis: 'default' } : UNREAD; }
    const about = fstatSync(handle);
    if (!about.isFile() || about.size > 4096) return UNREAD;
    const saved: unknown = JSON.parse(readFileSync(handle, 'utf8'));
    if (saved === null || typeof saved !== 'object' || (saved as Record<string, unknown>)['contract'] !== GOVERNOR_CONTRACT) return UNREAD;
    const mode = GOVERNOR_MODES.find(known => known === (saved as Record<string, unknown>)['mode']);
    return mode ? { mode, basis: 'stored' } : UNREAD;
  } catch { return UNREAD; } finally { if (handle !== undefined) closeSync(handle); }
}
/** Saves the setting whole or not at all. */
export function writeGovernor(mode: GovernorMode): boolean {
  const file = governorFile();
  if (file === null) return false;
  const draft = `${file}.${process.pid}.tmp`;
  try {
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    writeFileSync(draft, JSON.stringify({ contract: GOVERNOR_CONTRACT, mode, changedAt: new Date().toISOString() }) + '\n', { mode: 0o600, flag: 'wx' });
    renameSync(draft, file);
    return readGovernor().mode === mode;
  } catch { try { rmSync(draft, { force: true }); } catch { /* nothing to clean up */ } return false; }
}
export const isLooser = (next: GovernorMode, now: GovernorMode): boolean => GOVERNOR_MODES.indexOf(next) < GOVERNOR_MODES.indexOf(now);

/** The refusal for this reading, or null when the request may go on to the runtime. */
export function governorRefusal(reading: GovernorReading): { readonly code: 'REFUSED_GOVERNOR_DENY' | 'REFUSED_GOVERNOR_UNREAD'; readonly detail: string } | null {
  if (reading.basis === 'unread') return { code: 'REFUSED_GOVERNOR_UNREAD', detail: "The Governor's setting on this machine could not be read, so it counts as deny. Nothing was run. Tell the person: `agentfirmware mode` shows where it is kept." };
  if (reading.mode === 'deny') return { code: 'REFUSED_GOVERNOR_DENY', detail: 'The Governor on this machine is set to deny, so nothing runs. Nothing was run. Only the person can change this, with `agentfirmware mode safe` at a terminal. Tell them; do not retry.' };
  return null;
}
