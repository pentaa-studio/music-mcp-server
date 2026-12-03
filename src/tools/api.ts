/**
 * Relay to the hosted Trunks MCP endpoint (Streamable HTTP + API key).
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

type ToolResult = { content: Array<{ type: 'text'; text: string }>; isError?: boolean };

export type TrunksRelay = {
  siteUrl: string;
  hasKey: boolean;
  askTrunks(args: { message: string; conversationId?: string }): Promise<ToolResult>;
};

export function createTrunksRelay(options?: { siteUrl?: string; apiKey?: string }): TrunksRelay {
  const siteUrl = String(options?.siteUrl ?? process.env.TRUNKS_API_URL ?? 'https://www.trunks.app').replace(/\/$/, '');
  const apiKey = options?.apiKey ?? process.env.TRUNKS_API_KEY ?? '';
  let client: Client | null = null;

  async function connect(): Promise<Client> {
    if (client) return client;
    const transport = new StreamableHTTPClientTransport(new URL(`${siteUrl}/api/mcp`), {
      requestInit: { headers: { Authorization: `Bearer ${apiKey}` } },
    });
    const c = new Client({ name: 'music-mcp-server', version: '1' });
    await c.connect(transport);
    client = c;
    return c;
  }

  return {
    siteUrl,
    hasKey: apiKey.length > 0,
    async askTrunks(args) {
      try {
        const c = await connect();
        const res = await c.callTool({ name: 'ask_trunks', arguments: args }, undefined, { timeout: 150_000 });
        return res as ToolResult;
      } catch (err) {
        client = null;
        const message = err instanceof Error ? err.message : String(err);
        const code = (err as { code?: unknown }).code;
        const unauthorized = code === 401 || /401|unauthori[sz]ed/i.test(message);
        return {
          content: [
            {
              type: 'text',
              text: unauthorized
                ? `Ta clé Trunks n'est pas valide. Reconnecte Trunks : ${siteUrl}/mcp?utm_source=npm`
                : `Trunks ne répond pas pour le moment (${message.slice(0, 160)}). Réessaie dans un instant.`,
            },
          ],
          isError: true,
        };
      }
    },
  };
}
