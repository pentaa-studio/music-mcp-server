# Trunks MCP Server

[![Music MCP server](https://mcprush.com/badge/music-mcp/card.svg)](https://mcprush.com/to/music-mcp?ref=badge)

MCP (Model Context Protocol) server for Trunks Music - professional music analytics. Exposes Trunks data to AI agents (Claude, ChatGPT, Cursor, etc.).

**Trunks prédit l'avenir de la musique.**

## Tools

| Tool | Description |
|------|-------------|
| `search_artists` | Search artists by exact name. Use for specific artist lookup. |
| `discover_artists` | Discover artists by genre/region (e.g. "5 artistes reggae", "artistes pop fr"). First choice for genre discovery. |
| `get_artist_score` | Get Trunks Score and Scouting Score for an artist. |
| `compare_artists` | Compare 2-10 artists side-by-side (scores, followers, growth). |
| `get_charts` | Get top music charts by country (Apple Music). |

## Setup

### Option A — npx (recommended for production)

No clone or build required. Use once `music-mcp-server` is published to npm:

```bash
# Add to ~/.cursor/mcp.json or Cursor Settings > MCP
```

```json
{
  "mcpServers": {
    "trunks": {
      "command": "npx",
      "args": ["-y", "music-mcp-server"],
      "env": {
        "TRUNKS_API_URL": "https://trunks.app"
      }
    }
  }
}
```

For local development, use `http://localhost:3000` for `TRUNKS_API_URL`.

### Option B — URL (OAuth-like redirect)

Trunks exposes the MCP endpoint at `https://trunks.app/api/mcp` with an authorization flow (like Cursor or Claude connectors):

1. Client opens browser to:
   ```
   https://trunks.app/mcp/authorize?redirect_uri=http://localhost:3456/callback&client_id=trunks-mcp
   ```
2. User logs in, clicks **Authorize**.
3. Trunks redirects to `redirect_uri?token=xxx`.
4. Client receives the token and uses it for `/api/mcp` requests (`Authorization: Bearer <token>`).

No manual API key management.

### Option C — Local build (monorepo)

1. Install dependencies:

```bash
cd mcp-server
npm install
npm run build
```

2. Configure environment (optional, defaults to `https://www.trunks.app`):

Copy `.env.example` to `.env` and set:

```
TRUNKS_API_URL=http://localhost:3000
```

For production, use `https://trunks.app`.

3. Configure your MCP client (Cursor, Claude, etc.):

```json
{
  "mcpServers": {
    "trunks": {
      "command": "node",
      "args": ["/absolute/path/to/trunks-dev/mcp-server/dist/index.js"],
      "env": {
        "TRUNKS_API_URL": "https://trunks.app"
      }
    }
  }
}
```

Replace the path with your actual `mcp-server/dist/index.js` location.

### Option D — HTTP handler (embedded)

Trunks SaaS exposes the MCP endpoint at `https://trunks.app/api/mcp`. To embed in your own Next.js app, use `@modelcontextprotocol/sdk` with `WebStandardStreamableHTTPServerTransport` and the same tool logic.

### Trunks API

The MCP server calls the Trunks SaaS API. For production, the API is at `https://trunks.app`. For local dev, run the saas app:

```bash
cd saas
npm run dev
```

## Usage in Cursor

Once configured, you can ask Cursor (with Trunks MCP enabled):

- "Search for artist Billie Eilish in Trunks"
- "What's the Trunks Score for Drake?"
- "Compare Artist A and Artist B"

## Development

```bash
npm run build   # Compile TypeScript
npm run start   # Run compiled server (for testing)
```

**Note:** The server uses stdio transport. It expects to be spawned by an MCP client (Cursor, Claude Desktop, etc.) and will block waiting for JSON-RPC messages on stdin. Do not run it directly for interactive use.

## Publishing to npm

```bash
cd mcp-server
npm run build
npm version patch
npm publish
```

Bump `version` in `package.json` per [semver](https://semver.org/) when tools or config change.

## API Requirements

The MCP server requires these Trunks API routes:

- `GET /api/search?q=...&stream=false` - Artist search
- `GET /api/mcp/artist-score?artistId=...|artistName=...|artistSlug=...`
- `POST /api/mcp/compare-artists` - Body: `{ artistIds }` or `{ artistNames }`
- `POST /api/assistant/tools/rag-query` - Body: `{ query, collection: "artist", limit }` (limit 1-50, query ≤ 300 chars)
- `POST /api/assistant/tools/get-charts` - Body: `{ country, limit, type }`
