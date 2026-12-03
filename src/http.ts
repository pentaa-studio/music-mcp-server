/**
 * HTTP handler for MCP Streamable HTTP transport.
 * Use in Next.js /api/mcp or any Web Standard fetch handler.
 *
 * Stateless: a fresh server + transport per request. A single shared transport
 * only accepts one `initialize`, so every client after the first got
 * "Server already initialized" (and serverless instances do not share state anyway).
 */
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createTrunksFetch } from './tools/api.js';
import { createTrunksMcpServer } from './server.js';

/**
 * Handle an MCP HTTP request (GET, POST, or DELETE).
 * Use as Next.js route handler: return handleMcpHttpRequest(request, baseUrl)
 */
export async function handleMcpHttpRequest(
  request: Request,
  baseUrl: string
): Promise<Response> {
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  const server = createTrunksMcpServer(createTrunksFetch(baseUrl));
  await server.connect(transport);
  return transport.handleRequest(request);
}
