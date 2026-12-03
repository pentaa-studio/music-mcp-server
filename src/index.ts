#!/usr/bin/env node

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createTrunksFetch } from './tools/api.js';
import { createTrunksMcpServer } from './server.js';

const server = createTrunksMcpServer(createTrunksFetch());
const transport = new StdioServerTransport();
await server.connect(transport);
