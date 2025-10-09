#!/usr/bin/env python3

"""
HTTP Server wrapper for Site Checkin MCP Server
Converts MCP stdio interface to HTTP REST API for AWS deployment
"""

import asyncio
import json
import os
from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import uvicorn

# Import the existing MCP server functions
from .server import call_tool, list_tools

app = FastAPI(
    title="Site Checkin API",
    description="Site Check-in System API for contractor management",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ToolRequest(BaseModel):
    arguments: Dict[str, Any] = {}

class ToolResponse(BaseModel):
    success: bool
    data: Any = None
    error: str = None

@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "Site Checkin API", "status": "running"}

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "site-checkin-api"}

@app.get("/tools")
async def get_available_tools():
    """Get list of available MCP tools"""
    try:
        tools = await list_tools()
        return {"tools": [tool.dict() for tool in tools]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/tools/{tool_name}")
async def call_mcp_tool(tool_name: str, request: ToolRequest):
    """Call an MCP tool with the given arguments"""
    try:
        result = await call_tool(tool_name, request.arguments)
        
        # Parse the result from TextContent
        if result and len(result) > 0:
            content = result[0].text
            try:
                # Try to parse as JSON
                data = json.loads(content)
                return ToolResponse(success=True, data=data)
            except json.JSONDecodeError:
                # Return as plain text if not JSON
                return ToolResponse(success=True, data=content)
        else:
            return ToolResponse(success=False, error="No result returned")
            
    except Exception as e:
        return ToolResponse(success=False, error=str(e))

# Convenience endpoints for common operations
@app.post("/contractor/login")
async def contractor_login(request: ToolRequest):
    """Login a contractor"""
    return await call_mcp_tool("contractor_login", request)

@app.get("/sites")
async def get_sites():
    """Get all sites"""
    return await call_mcp_tool("get_sites", ToolRequest())

@app.post("/contractor/checkin")
async def contractor_checkin(request: ToolRequest):
    """Check in a contractor"""
    return await call_mcp_tool("contractor_checkin", request)

@app.post("/contractor/checkout")
async def contractor_checkout(request: ToolRequest):
    """Check out a contractor"""
    return await call_mcp_tool("contractor_checkout", request)

@app.post("/contractor/status")
async def contractor_status(request: ToolRequest):
    """Get contractor status"""
    return await call_mcp_tool("get_contractor_by_phone", request)

@app.post("/contractor/update-checkout")
async def update_expected_checkout(request: ToolRequest):
    """Update expected checkout time"""
    return await call_mcp_tool("update_expected_checkout", request)

@app.get("/timezone")
async def get_timezone_info():
    """Get timezone information"""
    return await call_mcp_tool("get_timezone_info", ToolRequest())

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8081))
    host = os.getenv("HOST", "0.0.0.0")
    
    print(f"Starting MCP HTTP Server on {host}:{port}")
    
    uvicorn.run(
        app, 
        host=host, 
        port=port,
        log_level="info"
    )