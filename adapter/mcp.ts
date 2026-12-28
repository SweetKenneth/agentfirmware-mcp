// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Kenneth E. Sweet Jr.
/** Standard stdio MCP server with exactly one tool, `firmware_execute`. No per-capability tools, resources or prompts. */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { createAgentFirmware, RUNTIME, type AgentFirmware } from './sdk.js';

export const INSTRUCTIONS = 'Call firmware_execute with a task in plain words and, where you have it, the material inside the task (in quotation marks or after a colon). One call is one job. A result with ok:false is a named stop, not an error to retry with the same wording. Output is observed, not independently verified, unless its qualification says TASK_VERIFIED.';

export function createMcpServer(firmware: AgentFirmware = createAgentFirmware()): Server {
  const server = new Server({ name: 'agentfirmware', version: RUNTIME.version }, { capabilities: { tools: {} }, instructions: INSTRUCTIONS });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [firmware.toolDefinition] }));
  server.setRequestHandler(CallToolRequestSchema, async (request, extra) => {
    if (request.params.name !== 'firmware_execute') throw new Error('UNKNOWN_TOOL');
    const result = await firmware.execute((request.params.arguments ?? {}) as never, { signal: extra.signal });
    return { content: [{ type: 'text', text: JSON.stringify(result) }], isError: !result.ok };
  });
  return server;
}

export async function serveStdio(): Promise<void> {
  const server = createMcpServer();
  await server.connect(new StdioServerTransport(process.stdin, process.stdout));
  process.stderr.write(`AgentFirmware ${RUNTIME.version} ready on stdio; one tool: firmware_execute.\n`);
}
