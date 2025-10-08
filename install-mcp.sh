#!/bin/bash

echo "🔧 Installing MCP Server dependencies..."

cd mcp-server-python

# Install the package in development mode with dependencies
pip install -e .

echo "✅ MCP Server dependencies installed!"
echo "📝 The MCP server should now have access to pytz and other dependencies."