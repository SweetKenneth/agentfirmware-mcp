// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { test } from "node:test";
import { readReceiptLink } from "./read-receipt.mjs";

const link = (v) => `https://agentfirmware.com/receipt#${Buffer.from(JSON.stringify(v)).toString("base64url")}`;
const mark = "a".repeat(32);

test("reads the request, the identity, the mark and the build", () => {
  assert.deepEqual(readReceiptLink(link([1, "Sort: b, a", "", mark, "5e90eb35"])), { request: "Sort: b, a", identity: null, mark, build: "5e90eb35" });
  assert.equal(readReceiptLink(link([1, "Sort: é, 日本", "developer", mark, "5e90eb35"])).request, "Sort: é, 日本");
});

test("anything else is not a receipt link", () => {
  for (const bad of ["", "https://agentfirmware.com/receipt", "x#not base64!", link([2, "a", "", mark, "5e90eb35"]), link([1, "a", "", "short", "5e90eb35"]), link([1, " ", "", mark, "5e90eb35"]), link({ a: 1 }), link([1, 5, "", mark, "5e90eb35"])]) assert.equal(readReceiptLink(bad), null, bad);
});
