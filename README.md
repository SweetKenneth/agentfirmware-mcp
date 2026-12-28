<p align="center"><img src="art/register.png" width="260" alt="A brass and teal cash register printing a receipt with a green tick on it."></p>

# AgentFirmware

**One-use tools for AI agents.** Your AI asks for something it can't do exactly. AgentFirmware puts together a small tool from ready-made parts, runs it once, hands back the answer with a receipt, and throws the tool away.

No AI model works out the answer. Ordinary code does, so the same request gives the same answer every time.

**[Try it in your browser](https://agentfirmware.com/#ask-box)** (no sign-up) · [What it can do](https://agentfirmware.com/tools) · [Website](https://agentfirmware.com)

## Connect your AI app

This is a hosted MCP server. There's nothing to install.

```
https://agentfirmware.com/mcp
```

1. [Sign up](https://agentfirmware.com/auth). It's free during the beta.
2. Add the address above to your AI app as a connector.
3. Sign in with your AgentFirmware account when your app asks.

**Claude:** Customize, then Connectors, then Add custom connector. Paste the address.

**Claude Code:**

```sh
claude mcp add --transport http agentfirmware https://agentfirmware.com/mcp
```

**Cursor** (`.cursor/mcp.json`):

```json
{ "mcpServers": { "agentfirmware": { "url": "https://agentfirmware.com/mcp" } } }
```

**VS Code** (`.vscode/mcp.json`):

```json
{ "servers": { "agentfirmware": { "type": "http", "url": "https://agentfirmware.com/mcp" } } }
```

We use it in Claude ourselves. The Cursor and VS Code settings follow each app's own format, and we haven't tried them ourselves yet. If one gives you trouble, [open an issue](../../issues).

## Ask it something

Say "Use AgentFirmware" the first few times, so your AI hands the job over instead of working it out in its head.

| You ask | You get |
|---|---|
| What's the monthly payment on a $20,000 loan at 6% for 5 years? | $386.66 a month. $3,199.36 of the total is interest. |
| Sold my jacket for $72 on eBay. It was a $10 thrift find. After 13.25% fees and $9.80 to ship it, where does that leave me? | You keep $42.66. |
| Remove duplicates from this list, then sort it: milk, eggs, bread, milk, apples, eggs | apples, bread, eggs, milk |
| Cron: 8pm Monday and Thursday | `0 20 * * 1,4` |

More than 380 jobs are listed with real answers on the [tools page](https://agentfirmware.com/tools).

### Or give your agent a job title

Say **"be my bookkeeper"**, **investigator**, **shop owner** or **developer**. Your agent keeps its own name and voice, and picks up the right jobs and a sensible way to work. Say "back to normal" when you're done. [Meet them](https://agentfirmware.com/identities).

## The tools

| Tool | What it does |
|---|---|
| `firmware_execute` | Takes one task in plain words, up to 4,000 characters, and returns the answer with a receipt. Optional: `goal`, `context`, `identity`. |
| `yapfm` | Lists yapFM's radio stations, says what's playing and gives you the live stream. |
| `harvest_repo` | Reads a public GitHub project and shows what's useful in it. Free for 3 projects a month, reading only. |
| `run_gauntlet` | Checks a public GitHub project of yours and reports back. Free for 3 projects a month, no repairs. |
| `library_search`, `build_intent`, `write_to_repo` | Match parts, build with them and send you a pull request. These need your own [SHPBL](https://shpbl.com) account. |

The last five run at SHPBL, our sister site. Add your SHPBL key on your [account page](https://agentfirmware.com/account) and your plan there sets the limits, not us. Never paste a key into a chat.

Requests in English work best. Short ones in Spanish, Portuguese, French, German, Italian, Chinese, Japanese and Korean are read too. No native speaker has checked those yet.

## Receipts you can check

Every answer says which jobs ran, that no AI model was used, and what it didn't understand. You can share a receipt as a link. The link holds the question and never the answer. Whoever opens it gets the answer worked out again, and a changed link gets caught.

[Open a real one](https://agentfirmware.com/receipt#WzEsIlNvbGQgbXkgamFja2V0IGZvciAkNzIgb24gZUJheS4gSXQgd2FzIGEgJDEwIHRocmlmdCBmaW5kLiBBZnRlciAxMy4yNSUgZmVlcyBhbmQgJDkuODAgdG8gc2hpcCBpdCwgd2hlcmUgZG9lcyB0aGF0IGxlYXZlIG1lPyIsIiIsIjM2MTYxZjA1ZjUwZjgyMWY1NTRhZDM5OTY0NmZmMGM3IiwiNWU5MGViMzUiXQ), or see exactly what a link carries without opening it (Node 20 or newer, no packages needed):

```sh
node tools/read-receipt.mjs "<the link>"
```

## What it won't do

- Chat, write or draw. Your AI does that.
- Act in your accounts. The one exception is a pull request to your own repository, and only if you add an SHPBL account and say yes to it.
- Guess. If it can't read a request, it says so and runs nothing.

It misses things. On the last requests it had never seen before, the Shop Owner answered 20 of 35 and the Developer 43 of 51. None of those answers were wrong, and it declined the rest or asked a question. We wrote that test ourselves, so check anything that matters.

**Limits:** 20 runs a minute and 200 an hour with an account. 10 a minute and 60 an hour in the browser without one.

## What's open and what isn't

| Part | License |
|---|---|
| Everything in this repository except the name, logo and drawings | [Apache 2.0](LICENSE) |
| The engine | Proprietary, and not in this repository. [License](LICENSE-ENGINE.md) |
| The name, logo and drawings | All rights reserved. See [NOTICE](NOTICE) |

- [`spec/`](spec/KERNEL-1.md): KERNEL/1, the format every answer comes back in.
- [`adapter/`](adapter): the front door for a downloadable version we haven't released yet. It needs the engine, so it won't run by itself.
- [`tools/`](tools): the receipt link reader.
- [`server.json`](server.json): the listing for MCP directories.

## Privacy and safety

The [Privacy Policy](https://agentfirmware.com/privacy) says what's kept and what isn't, and the [Safety page](https://agentfirmware.com/safety) covers what gets blocked. Found a security problem? Email support@agentfirmware.com and [please don't open an issue](SECURITY.md).

## Help

[FAQ](https://agentfirmware.com/faq) · [Open an issue](../../issues) · support@agentfirmware.com

If it saved you from a wrong answer, a star helps other people find it.

---

Made by [Kenneth E. Sweet Jr.](https://kesjr.com) Another KESJr Collective Project. Independent, and not affiliated with Anthropic, OpenAI, Cursor, Microsoft or anyone else named here.
