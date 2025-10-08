#!/usr/bin/env node

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');

// Create a simple MCP server
const server = new Server(
  {
    name: 'site-checkin-simple',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'test_connection',
        description: 'Test if MCP connection is working',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'get_contractor_info',
        description: 'Get contractor information by phone',
        inputSchema: {
          type: 'object',
          properties: {
            phone: {
              type: 'string',
              description: 'Phone number',
            },
          },
          required: ['phone'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case 'test_connection':
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              message: 'MCP connection is working!',
              timestamp: new Date().toISOString(),
            }, null, 2),
          },
        ],
      };

    case 'get_contractor_info':
      const { phone } = args;
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              phone: phone,
              status: 'checked_out',
              lastSite: 'Downtown Construction Site',
              lastCheckout: '2025-10-06T23:17:41.000Z',
              message: 'Retrieved from simple MCP server',
            }, null, 2),
          },
        ],
      };

    default:
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ error: `Unknown tool: ${name}` }, null, 2),
          },
        ],
        isError: true,
      };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Simple MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});