.PHONY: help install start stop dev mcp-server nextjs test clean logs status models

# Default model - can be overridden with MODEL=your_model
MODEL ?= qwen3:8b

# Default target
help:
	@echo "🚀 Site Check-in Chat System"
	@echo ""
	@echo "Available commands:"
	@echo "  make install                    - Install all dependencies"
	@echo "  make start [MODEL=model_name]   - Start all services (MCP server + Next.js)"
	@echo "  make stop                       - Stop all services"
	@echo "  make dev                        - Start Next.js in development mode"
	@echo "  make mcp-server                 - Start only the MCP HTTP server"
	@echo "  make test                       - Test if all services are running"
	@echo "  make logs                       - Show logs from running services"
	@echo "  make status                     - Check status of all services"
	@echo "  make models                     - List available Ollama models"
	@echo "  make clean                      - Clean up log files and PIDs"
	@echo ""
	@echo "Examples:"
	@echo "  make start                      - Use default model ($(MODEL))"
	@echo "  make start MODEL=gpt-oss        - Use gpt-oss model"
	@echo "  make start MODEL=phi4:14b       - Use phi4:14b model"
	@echo "  make start MODEL=llama3:8b      - Use llama3:8b model"

# Install dependencies
install:
	@echo "📦 Installing Node.js dependencies..."
	npm install
	@echo "🐍 Setting up Python MCP server..."
	cd mcp-server-python && python3 -m venv venv
	cd mcp-server-python && . venv/bin/activate && pip install --upgrade pip
	cd mcp-server-python && . venv/bin/activate && pip install -e .
	@echo "🗄️ Setting up database..."
	@./scripts/db-env.sh npm run db:setup
	@echo "✅ Installation complete!"

# Check if Ollama is running and model is available
check-ollama:
	@echo "🔍 Checking Ollama and model $(MODEL)..."
	@OLLAMA_URL=$${OLLAMA_URL:-http://localhost:11434}; \
	curl -s $$OLLAMA_URL/api/tags > /dev/null || (echo "❌ Ollama is not running at $$OLLAMA_URL. Please start it with: ollama serve" && exit 1)
	@echo "✅ Ollama is running"
	@echo "🔍 Checking if model $(MODEL) is available..."
	@OLLAMA_URL=$${OLLAMA_URL:-http://localhost:11434}; \
	curl -s $$OLLAMA_URL/api/tags | grep -q "$(MODEL)" || (echo "⚠️  Model $(MODEL) not found. Available models:" && curl -s $$OLLAMA_URL/api/tags | jq -r '.models[].name' 2>/dev/null || echo "Could not list models" && echo "To pull the model: ollama pull $(MODEL)" && exit 1)
	@echo "✅ Model $(MODEL) is available"

# Start MCP server
mcp-server:
	@echo "🔧 Starting MCP HTTP Server..."
	@if lsof -i :8081 > /dev/null 2>&1; then \
		echo "⚠️  Port 8081 is already in use. MCP server may already be running."; \
	else \
		cd mcp-server-python && \
		. venv/bin/activate && \
		nohup python -m site_checkin_mcp.http_server > ../mcp-server.log 2>&1 & \
		echo $$! > ../mcp-server.pid && \
		echo "🔧 MCP server starting... (PID: $$(cat ../mcp-server.pid))"; \
		sleep 3; \
		MCP_URL=$${MCP_SERVER_URL:-http://localhost:8081}; \
		if curl -s $$MCP_URL/health > /dev/null 2>&1; then \
			echo "✅ MCP HTTP Server is ready at $$MCP_URL"; \
		else \
			echo "❌ MCP server failed to start. Check mcp-server.log"; \
		fi \
	fi

# Start Next.js with model configuration
nextjs:
	@echo "🌐 Starting Next.js application with model $(MODEL)..."
	@if lsof -i :3000 > /dev/null 2>&1; then \
		echo "⚠️  Port 3000 is already in use. Next.js may already be running."; \
	else \
		echo "$(MODEL)" > .ollama-model && \
		OLLAMA_MODEL=$(MODEL) nohup npm run dev > nextjs.log 2>&1 & \
		echo $$! > nextjs.pid && \
		echo "🌐 Next.js starting with model $(MODEL)... (PID: $$(cat nextjs.pid))"; \
		sleep 5; \
		NEXT_URL=$${NEXT_PUBLIC_BASE_URL:-http://localhost:3000}; \
		if curl -s $$NEXT_URL > /dev/null 2>&1; then \
			echo "✅ Next.js is ready at $$NEXT_URL with model $(MODEL)"; \
		else \
			echo "❌ Next.js failed to start. Check nextjs.log"; \
		fi \
	fi

# Start all services
start: check-ollama mcp-server nextjs
	@echo ""
	@echo "🎉 All services are running!"
	@echo ""
	@echo "🤖 AI Model: $(MODEL)"
	@echo "📱 Chat Interface: http://localhost:3000/chat"
	@echo "🏠 Home Page: http://localhost:3000"
	@echo "🔧 MCP API: http://localhost:8081"
	@echo ""
	@echo "📊 Monitor with: make logs"
	@echo "🛑 Stop with: make stop"
	@echo ""
	@echo "💡 To use a different model next time:"
	@echo "   make start MODEL=your_model_name"

# Development mode (Next.js only)
dev:
	@echo "🚀 Starting Next.js in development mode..."
	npm run dev

# Stop all services
stop:
	@echo "🛑 Stopping all services..."
	@if [ -f mcp-server.pid ]; then \
		PID=$$(cat mcp-server.pid); \
		if kill -0 $$PID 2>/dev/null; then \
			echo "   Stopping MCP server (PID: $$PID)"; \
			kill $$PID; \
		fi; \
		rm -f mcp-server.pid; \
	fi
	@if [ -f nextjs.pid ]; then \
		PID=$$(cat nextjs.pid); \
		if kill -0 $$PID 2>/dev/null; then \
			echo "   Stopping Next.js (PID: $$PID)"; \
			kill $$PID; \
		fi; \
		rm -f nextjs.pid; \
	fi
	@# Kill any remaining processes on our ports
	@if lsof -ti :3000 > /dev/null 2>&1; then \
		echo "   Cleaning up remaining Next.js processes"; \
		lsof -ti :3000 | xargs kill 2>/dev/null || true; \
	fi
	@if lsof -ti :8081 > /dev/null 2>&1; then \
		echo "   Cleaning up remaining MCP server processes"; \
		lsof -ti :8081 | xargs kill 2>/dev/null || true; \
	fi
	@echo "✅ All services stopped!"

# Test services
test:
	@echo "🔍 Testing services..."
	@node test-setup.js

# Show logs
logs:
	@echo "📊 Service Logs (Press Ctrl+C to exit)"
	@echo "============================================"
	@if [ -f mcp-server.log ] && [ -f nextjs.log ]; then \
		tail -f mcp-server.log nextjs.log; \
	elif [ -f mcp-server.log ]; then \
		tail -f mcp-server.log; \
	elif [ -f nextjs.log ]; then \
		tail -f nextjs.log; \
	else \
		echo "No log files found. Services may not be running."; \
	fi

# Check status
status:
	@echo "📊 Service Status"
	@echo "=================="
	@OLLAMA_URL=$${OLLAMA_URL:-http://localhost:11434}; \
	echo -n "Ollama ($$OLLAMA_URL): "; \
	if curl -s $$OLLAMA_URL/api/tags > /dev/null 2>&1; then \
		echo "✅ Running"; \
	else \
		echo "❌ Not running"; \
	fi
	@MCP_URL=$${MCP_SERVER_URL:-http://localhost:8081}; \
	echo -n "MCP Server ($$MCP_URL): "; \
	if curl -s $$MCP_URL/health > /dev/null 2>&1; then \
		echo "✅ Running"; \
	else \
		echo "❌ Not running"; \
	fi
	@NEXT_URL=$${NEXT_PUBLIC_BASE_URL:-http://localhost:3000}; \
	echo -n "Next.js ($$NEXT_URL): "; \
	if curl -s $$NEXT_URL > /dev/null 2>&1; then \
		echo "✅ Running"; \
	else \
		echo "❌ Not running"; \
	fi
	@echo ""
	@echo "🤖 Current Model Configuration:"
	@if [ -f .ollama-model ]; then \
		echo "   Model: $$(cat .ollama-model)"; \
	elif [ -n "$(OLLAMA_MODEL)" ]; then \
		echo "   Model: $(OLLAMA_MODEL) (from environment)"; \
	else \
		echo "   Model: qwen3:8b (default)"; \
	fi

# List available models
models:
	@echo "🤖 Available Ollama Models"
	@echo "=========================="
	@OLLAMA_URL=$${OLLAMA_URL:-http://localhost:11434}; \
	if curl -s $$OLLAMA_URL/api/tags > /dev/null 2>&1; then \
		curl -s $$OLLAMA_URL/api/tags | jq -r '.models[] | "  \(.name) (\(.size/1024/1024/1024 | floor)GB)"' 2>/dev/null || \
		curl -s $$OLLAMA_URL/api/tags | grep -o '"name":"[^"]*"' | sed 's/"name":"//g' | sed 's/"//g' | sed 's/^/  /'; \
	else \
		echo "❌ Ollama is not running. Start it with: ollama serve"; \
	fi
	@echo ""
	@echo "💡 To use a model: make start MODEL=model_name"

# Clean up
clean:
	@echo "🧹 Cleaning up..."
	rm -f mcp-server.log nextjs.log mcp-server.pid nextjs.pid .ollama-model
	@echo "✅ Cleanup complete!"