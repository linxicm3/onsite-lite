# Site Check-in AI Chat Interface

This is a Next.js web UI that integrates with your local Ollama model (phi4:14b) and the site-checkin MCP functions to provide an AI-powered chat interface for managing contractor check-ins and site operations.

## Features

- **AI-Powered Chat**: Natural language interface powered by your local Ollama phi4:14b model
- **MCP Integration**: Direct integration with site-checkin MCP functions for real-time data
- **Site Management**: View and manage all available sites
- **Contractor Operations**: Check-in, check-out, and track contractors
- **Real-time Updates**: Live data from the site check-in system

## Setup

### Prerequisites

1. **Ollama**: Make sure Ollama is running locally with the phi4:14b model
   ```bash
   ollama serve
   ollama pull phi4:14b
   ```

2. **MCP Server**: The MCP HTTP server needs to be running on port 8081

### Running the Application

1. **Install dependencies** (first time only):
   ```bash
   make install
   ```

2. **Start all services** (recommended):
   ```bash
   # Use default model (qwen3:8b)
   make start
   
   # Or specify a different model
   make start MODEL=gpt-oss
   make start MODEL=phi4:14b
   make start MODEL=llama3:8b
   ```
   This starts both the MCP HTTP server and the Next.js development server.

3. **Or start them separately**:
   ```bash
   # Start MCP server only
   make mcp-server
   
   # Start Next.js only
   make dev
   ```

4. **Access the chat interface**:
   - Open http://localhost:3000/chat
   - Start chatting with the AI assistant!

## Makefile Commands

The project includes a comprehensive Makefile for easy management:

```bash
# Install all dependencies
make install

# Start all services (MCP + Next.js)
make start

# Stop all services
make stop

# Start only Next.js in dev mode
make dev

# Start only MCP server
make mcp-server

# Test if services are running
make test

# Check service status
make status

# List available Ollama models
make models

# View service logs
make logs

# Clean up log files
make clean

# Show help
make help
```

## Usage Examples

Try asking the AI assistant:

- "Show me all available sites"
- "Check in contractor John Doe with phone 1234567890 to site1 until 5pm for maintenance work"
- "Who is currently checked in?"
- "Get contractor details for phone 1234567890"
- "Check out contractor with phone 1234567890"
- "Update expected checkout time for phone 1234567890 to 6pm"

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js UI    │───▶│   Ollama API    │    │  MCP Functions  │
│   (Chat Page)   │    │   (phi4:14b)    │    │   (HTTP API)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                        │                        ▲
         │                        │                        │
         └────────────────────────┼────────────────────────┘
                                  │
                            Function Calls
                         (Site Management)
```

## API Endpoints

The chat interface uses these internal API routes:

- `POST /api/chat` - Main chat endpoint that coordinates with Ollama and MCP
- `GET /api/mcp/sites` - Get all sites
- `GET /api/mcp/contractor/[phone]` - Get contractor by phone
- `POST /api/mcp/contractor/login` - Login contractor
- `POST /api/mcp/contractor/checkin` - Check in contractor
- `POST /api/mcp/contractor/checkout` - Check out contractor
- `POST /api/mcp/contractor/update-checkout` - Update expected checkout
- `GET /api/mcp/timezone` - Get timezone info

## Configuration

Environment variables:
- `MCP_SERVER_URL` - URL of the MCP HTTP server (default: http://localhost:8081)
- `NEXT_PUBLIC_BASE_URL` - Base URL for the Next.js app (default: http://localhost:3000)

## Troubleshooting

1. **Check service status**: `make status`
2. **View logs**: `make logs`
3. **Ollama not responding**: Make sure Ollama is running with `ollama serve` and `ollama pull phi4:14b`
4. **MCP functions not working**: Run `make mcp-server` to start the MCP HTTP server
5. **Chat not loading**: Run `make start` to start all services
6. **Port conflicts**: Run `make stop` then `make start` to restart services
7. **Clean restart**: Run `make stop && make clean && make start`