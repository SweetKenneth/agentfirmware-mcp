#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Kenneth E. Sweet Jr.
// Shows what a shared AgentFirmware receipt link carries, without opening it or using the network.
// Usage: node tools/read-receipt.mjs "https://agentfirmware.com/receipt#..."

/** Returns what the link holds, or null if it isn't a receipt link. */
export function readReceiptLink(link) {
  const code = String(link).split("#")[1] ?? "";
  if (!/^[A-Za-z0-9_-]+$/.test(code)) return null;
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.from(code, "base64url"));
    const v = JSON.parse(text);
    if (!Array.isArray(v) || v.length !== 5 || v[0] !== 1 || !v.slice(1).every((x) => typeof x === "string")) return null;
    const [, request, identity, mark, build] = v;
    if (!request.trim() || !/^[0-9a-f]{32}$/.test(mark) || !/^[0-9a-f]{8}$/.test(build)) return null;
    return { request, identity: identity || null, mark, build };
  } catch {
    return null;
  }
}

// A request can hold characters that hide or reorder text on a screen. They are printed as codes instead.
const visible = (s) => s.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

if (process.argv[1] && import.meta.url === (await import("node:url")).pathToFileURL((await import("node:fs")).realpathSync(process.argv[1])).href) {
  const found = readReceiptLink(process.argv[2] ?? "");
  if (!found) {
    console.error("That isn't an AgentFirmware receipt link.");
    process.exitCode = 1;
  } else {
    console.log(`Request:       ${visible(found.request)}`);
    console.log(`Asked as:      ${found.identity ? visible(found.identity) : "no identity"}`);
    console.log(`Answer's mark: ${found.mark}`);
    console.log(`Engine build:  ${found.build}`);
    console.log("\nThe answer isn't in the link. Open it and AgentFirmware works it out again.");
  }
}
