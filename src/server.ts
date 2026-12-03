/**
 * Factory to create Trunks MCP server with all tools.
 * Used by stdio (index.ts) and HTTP (http.ts) entry points.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { createRequire } from 'node:module';
import { z } from 'zod';

const { version } = createRequire(import.meta.url)('../package.json') as { version: string };

export type TrunksFetch = (
  path: string,
  options?: { method?: string; body?: unknown }
) => Promise<{ ok: boolean; data: unknown }>;

export function createTrunksMcpServer(fetch: TrunksFetch): McpServer {
  const server = new McpServer({
    name: 'trunks-music',
    version,
    description: "Trunks Music - Professional music analytics. Trunks prédit l'avenir de la musique.",
  });

  server.tool(
    'search_artists',
    'Search artists by exact name or partial match. Use when you have a specific artist name. For genre/criteria discovery (e.g. "trouve 5 artistes reggae"), use discover_artists instead.',
    {
      query: z.string().min(1).max(200).describe('Search query for artist name'),
      limit: z.number().int().min(1).max(50).optional().default(20).describe('Max number of results (1-50)'),
    },
    async ({ query, limit }) => {
      const { ok, data } = await fetch(
        `/api/search?q=${encodeURIComponent(query)}&stream=false`
      );
      if (!ok || !(data && typeof data === 'object' && 'artists' in data)) {
        return {
          content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Search failed', data }) }],
          isError: true,
        };
      }
      const artists = (data as { artists?: unknown[] }).artists || [];
      const limited = artists.slice(0, limit);
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(limited, null, 2) }],
      };
    }
  );

  server.tool(
    'discover_artists',
    'Discover artists by genre, region, or natural language query. FIRST CHOICE for "trouve X artistes [genre]", "cherche des artistes r&b", "5 artistes pop urbaine fr". Uses semantic/vector search. Do NOT use search_artists for genre discovery.',
    {
      query: z.string().min(1).max(300).describe('Natural language query: genre, region, style (e.g. "5 artistes reggae", "artistes pop urbaine fr")'),
      limit: z.number().int().min(1).max(50).optional().default(10).describe('Max number of artists (1-50)'),
    },
    async ({ query, limit }) => {
      const cappedLimit = Math.min(Math.max(limit, 1), 50);
      const { ok, data } = await fetch('/api/assistant/tools/rag-query', {
        method: 'POST',
        body: { query, collection: 'artist', limit: cappedLimit },
      });
      if (!ok || !(data && typeof data === 'object')) {
        return {
          content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Discover failed', data }) }],
          isError: true,
        };
      }
      const res = data as { success?: boolean; results?: unknown[] };
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(res.results ?? [], null, 2) }],
      };
    }
  );

  server.tool(
    'get_artist_score',
    'Get Trunks Score and Scouting Score for an artist. Use for "what is X score?", "Trunks Score of Y".',
    {
      artistId: z.string().optional().describe('Artist ID'),
      artistName: z.string().optional().describe('Artist name'),
      artistSlug: z.string().optional().describe('Artist slug'),
    },
    async (args) => {
      const params = new URLSearchParams();
      if (args.artistId) params.set('artistId', args.artistId);
      if (args.artistName) params.set('artistName', args.artistName);
      if (args.artistSlug) params.set('artistSlug', args.artistSlug);
      if (params.toString() === '') {
        return {
          content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Provide artistId, artistName, or artistSlug' }) }],
          isError: true,
        };
      }
      const { ok, data } = await fetch(`/api/mcp/artist-score?${params}`);
      if (!ok) {
        return { content: [{ type: 'text' as const, text: JSON.stringify(data) }], isError: true };
      }
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    'compare_artists',
    'Compare 2-10 artists side-by-side: scores, followers, growth. Use for "compare X and Y", "SCH vs PLK".',
    {
      artistIds: z.array(z.string()).optional().describe('List of artist IDs (2-10)'),
      artistNames: z.array(z.string()).optional().describe('List of artist names (2-10)'),
    },
    async (args) => {
      const ids = args.artistIds;
      const names = args.artistNames;
      if ((!ids || ids.length === 0) && (!names || names.length === 0)) {
        return {
          content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Provide artistIds or artistNames (2-10 artists)' }) }],
          isError: true,
        };
      }
      const arr = ids ?? names ?? [];
      if (arr.length < 2 || arr.length > 10) {
        return {
          content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Provide between 2 and 10 artists' }) }],
          isError: true,
        };
      }
      const body = ids ? { artistIds: ids } : { artistNames: names };
      const { ok, data } = await fetch('/api/mcp/compare-artists', { method: 'POST', body });
      if (!ok) {
        return { content: [{ type: 'text' as const, text: JSON.stringify(data) }], isError: true };
      }
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    'get_charts',
    'Get top music charts by country (Apple Music). Use for "top 5 France", "charts France". Country codes: fr, us, gb, de, es.',
    {
      country: z.string().optional().default('fr').describe('Country code: fr, us, gb, de, es'),
      limit: z.number().int().min(1).max(50).optional().default(5).describe('Number of items (1-50)'),
      type: z.enum(['songs', 'albums', 'playlists', 'music-videos']).optional().default('songs'),
    },
    async ({ country, limit, type }) => {
      const { ok, data } = await fetch('/api/assistant/tools/get-charts', {
        method: 'POST',
        body: {
          country: country.toLowerCase(),
          limit: Math.min(Math.max(limit, 1), 50),
          type,
        },
      });
      if (!ok) {
        return { content: [{ type: 'text' as const, text: JSON.stringify(data) }], isError: true };
      }
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    }
  );

  return server;
}
