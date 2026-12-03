#!/usr/bin/env node

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createTrunksRelay } from './tools/api.js';
import { createTrunksMcpServer } from './server.js';

const server = createTrunksMcpServer(createTrunksRelay());
await server.connect(new StdioServerTransport());
