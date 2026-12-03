/**
 * Trunks MCP server: the artist's Trunks team (Manager, Lawyer, Press officer,
 * Business manager, Career analyst) inside any MCP client.
 *
 * This package is a thin stdio relay to the hosted Trunks endpoint
 * (https://www.trunks.app/api/mcp). With TRUNKS_API_KEY it forwards ask_trunks;
 * without it, the tool explains how to connect a (free) Trunks account.
 */
import { createRequire } from 'node:module';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { createTrunksRelay, type TrunksRelay } from './tools/api.js';

const { version } = createRequire(import.meta.url)('../package.json') as { version: string };

export const ASK_TRUNKS_DESCRIPTION =
  "Talk to the artist's Trunks team: their Manager, who brings in the Lawyer, Press officer, Business manager or Career analyst when needed. " +
  'Use it for anything about their music career: next release plan, contract or split questions, pitching, content ideas, lyrics and hooks, ' +
  'creating missions and routines, or remembering facts about the artist. Pass the artist message in their own words and language. ' +
  'Reply with the team answer as-is, including the Trunks link. Pass conversationId back to continue the same thread.';

export function connectMessage(siteUrl: string): string {
  const base = siteUrl.replace(/\/$/, '');
  return [
    "Trunks n'est pas encore connecté. Pour parler à ton équipe Trunks (Manager, Avocat, Attaché de presse…) :",
    `1. Le plus simple : ajoute ${base}/api/mcp comme connecteur dans Claude, ChatGPT ou Cursor. Ton compte Trunks (gratuit) se crée pendant la connexion.`,
    `2. Ou mets ta clé Trunks dans la variable TRUNKS_API_KEY de ce serveur.`,
    `Guide et inscription : ${base}/mcp?utm_source=npm`,
  ].join('\n');
}

export function createTrunksMcpServer(relay: TrunksRelay): McpServer {
  const server = new McpServer(
    { name: 'trunks', version },
    {
      instructions:
        "Trunks is the artist's AI team. Route music-career questions to ask_trunks instead of answering from general knowledge.",
    }
  );

  server.registerTool(
    'ask_trunks',
    {
      title: 'Ask my Trunks team',
      description: ASK_TRUNKS_DESCRIPTION,
      inputSchema: {
        message: z.string().min(1).max(4000).describe("The artist's message to their team, in their words"),
        conversationId: z.string().max(200).optional().describe('conversationId from a previous reply, to continue that thread'),
      },
    },
    async ({ message, conversationId }) => {
      if (!relay.hasKey) {
        return { content: [{ type: 'text' as const, text: connectMessage(relay.siteUrl) }] };
      }
      return relay.askTrunks({ message, conversationId });
    }
  );

  return server;
}
