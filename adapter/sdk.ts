// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Kenneth E. Sweet Jr.
/**
 * AgentFirmware SDK: a typed front door to the compiled local runtime. One request in, one receipt out.
 * The runtime decides and executes; this file adds no routing, no model call and no network access.
 */
import { governorRefusal, readGovernor } from './governor.js';
import { createRuntime, RUNTIME, type FirmwareResult, type FirmwareToolDefinition, type InstalledCapability } from '../runtime/agentfirmware-runtime.js';

export type { FirmwareResult, FirmwareToolDefinition, InstalledCapability };
export { RUNTIME, readGovernor };
export type { GovernorMode, GovernorReading } from './governor.js';

/** A request for one job. `context` carries supplied material under semantic tags (see spec/KERNEL-1.md). */
export interface FirmwareRequest { readonly task: string; readonly goal?: string; readonly context?: Readonly<Record<string, unknown>> }
export interface AgentFirmware {
  /** The single tool this runtime offers, exactly as an MCP client sees it. */
  readonly toolDefinition: FirmwareToolDefinition;
  /** Runs one request. A stop is a normal result with `ok: false` and a named code; it never throws for a refusal. */
  execute(request: FirmwareRequest, options?: { signal?: AbortSignal }): Promise<FirmwareResult>;
  /** What is installed. A listing is not a promise that a given wording will be understood. */
  inventory(): readonly InstalledCapability[];
}

/** Largest request this adapter passes on, in UTF-8 bytes. The runtime applies its own, stricter limits per field. */
export const MAX_REQUEST_BYTES = 262_144;

export function createAgentFirmware(): AgentFirmware {
  const runtime = createRuntime();
  return Object.freeze({
    toolDefinition: runtime.toolDefinition,
    inventory: () => runtime.inventory(),
    execute: async (request: FirmwareRequest, options: { signal?: AbortSignal } = {}) => {
      // Read on every request, so a change takes effect at once in a server that is already running.
      const refused = governorRefusal(readGovernor());
      if (refused) return stopped(refused.code, refused.detail);
      let bytes: number;
      try { bytes = Buffer.byteLength(JSON.stringify(request) ?? ''); } catch { bytes = Infinity; }
      if (bytes > MAX_REQUEST_BYTES) return stopped('INVALID_REQUEST', 'The request is larger than this adapter passes on; nothing was run.');
      return runtime.execute(request, options);
    },
  });
}
function stopped(code: string, detail: string): FirmwareResult {
  return { ok: false, code, detail, correlationId: '', modelCalls: 0, disposed: true, cached: false };
}
