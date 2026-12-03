# Trunks for Artists MCP

[![Music MCP server](https://mcprush.com/badge/music-mcp/card.svg)](https://mcprush.com/to/music-mcp?ref=badge)

Your **Trunks team** inside Claude, ChatGPT, Cursor or any MCP client: your Manager, who brings in your Lawyer, Press officer, Business manager or Career analyst when needed.

They know your project, create your missions, and every conversation stays in your Trunks space, where your specialists' replies land.

## Connect (recommended)

Add this URL as a connector. Your Trunks account (free) is created or linked during the OAuth sign-in.

```
https://www.trunks.app/api/mcp
```

- **Claude**: Settings → Connectors → Add custom connector.
- **ChatGPT**: Settings → Apps & Connectors → Create.
- **Cursor**: `{ "mcpServers": { "trunks": { "url": "https://www.trunks.app/api/mcp" } } }`

Guide: https://www.trunks.app/mcp

## stdio relay (this package)

For clients that only run local MCP servers:

```json
{
  "mcpServers": {
    "trunks": {
      "command": "npx",
      "args": ["-y", "music-mcp-server"],
      "env": { "TRUNKS_API_KEY": "<your Trunks key>" }
    }
  }
}
```

Without `TRUNKS_API_KEY`, the tool explains how to connect Trunks.

| Variable | Default | |
|---|---|---|
| `TRUNKS_API_KEY` | none | Your Trunks key (Bearer) |
| `TRUNKS_API_URL` | `https://www.trunks.app` | Trunks site, e.g. `http://localhost:3000` in development |

## Tool

| Tool | What it does |
|---|---|
| `ask_trunks` | Sends the artist's message to their Trunks team and returns the answer, with a link to the conversation in Trunks. Pass `conversationId` back to continue the same thread. |

Examples:
- "Ask my Trunks team for a release plan for my single in 3 weeks"
- "Trunks: my label offers me a 360 deal, what should I check?"
- "Create a Trunks mission to prepare my playlist pitch"

## Development

```bash
npm install
npm run build
TRUNKS_API_URL=http://localhost:3000 TRUNKS_API_KEY=... node dist/index.js
```
