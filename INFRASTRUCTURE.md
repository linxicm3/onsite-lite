# Site Check-in System Infrastructure

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                    USER INTERFACES                                  │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   🏠 Home Page   │  │  💬 AI Chat     │  │ 👷 Contractor   │  │ 🛡️  Admin      │ │
│  │                 │  │   Interface     │  │    Portal       │  │    Portal      │ │
│  │  - Portal Links │  │  - Natural Lang │  │  - Check-in/out │  │  - Dashboard   │ │
│  │  - Navigation   │  │  - AI Toggle    │  │  - Site Select  │  │  - Reports     │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
│           │                     │                     │                     │        │
└───────────┼─────────────────────┼─────────────────────┼─────────────────────┼────────┘
            │                     │                     │                     │
            └─────────────────────┼─────────────────────┼─────────────────────┘
                                  │                     │
┌─────────────────────────────────┼─────────────────────┼─────────────────────────────┐
│                           NEXT.JS APPLICATION (Port 3000)                          │
├─────────────────────────────────┼─────────────────────┼─────────────────────────────┤
│                                 │                     │                             │
│  ┌─────────────────────────────────────────────────────────────────────────────┐   │
│  │                        FRONTEND LAYER                                      │   │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────────┐ │   │
│  │  │   React Pages   │  │   Components    │  │        Styling              │ │   │
│  │  │                 │  │                 │  │                             │ │   │
│  │  │ • /chat         │  │ • Navigation    │  │ • Tailwind CSS              │ │   │
│  │  │ • /contractor   │  │ • Chat UI       │  │ • Custom CSS                │ │   │
│  │  │ • /admin        │  │ • Forms         │  │ • Responsive Design         │ │   │
│  │  │ • /             │  │ • Loading       │  │ • Dark/Light Theme          │ │   │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────────────────┘ │   │
│  └─────────────────────────────────────────────────────────────────────────────┘   │
│                                 │                                                   │
│  ┌─────────────────────────────────────────────────────────────────────────────┐   │
│  │                         API LAYER                                          │   │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────────┐ │   │
│  │  │   Chat API      │  │    MCP APIs     │  │      Standard APIs          │ │   │
│  │  │                 │  │                 │  │                             │ │   │
│  │  │ • /api/chat     │  │ • /api/mcp/     │  │ • /api/contractor/          │ │   │
│  │  │ • Ollama Proxy  │  │   sites         │  │ • /api/admin/               │ │   │
│  │  │ • Function Call │  │ • /api/mcp/     │  │ • /api/sites/               │ │   │
│  │  │ • Response      │  │   contractor/   │  │ • Authentication            │ │   │
│  │  │   Processing    │  │ • /api/mcp/     │  │ • File Upload               │ │   │
│  │  │                 │  │   timezone      │  │                             │ │   │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────────────────┘ │   │
│  └─────────────────────────────────────────────────────────────────────────────┘   │
│                                 │                                                   │
│  ┌─────────────────────────────────────────────────────────────────────────────┐   │
│  │                      INTEGRATION LAYER                                     │   │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────────┐ │   │
│  │  │   MCP Client    │  │   Prisma ORM    │  │      Utilities              │ │   │
│  │  │                 │  │                 │  │                             │ │   │
│  │  │ • HTTP Client   │  │ • Database      │  │ • Validation (Zod)          │ │   │
│  │  │ • Fallback      │  │   Models        │  │ • Date Utils (date-fns)     │ │   │
│  │  │ • Mock Data     │  │ • Migrations    │  │ • Styling (clsx, tw-merge)  │ │   │
│  │  │ • Error Handle  │  │ • Seeding       │  │ • Icons (Lucide React)      │ │   │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────────────────┘ │   │
│  └─────────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────────┘
            │                     │                     │
            │                     │                     │
┌───────────▼─────────────────────▼─────────────────────▼─────────────────────────────┐
│                              EXTERNAL SERVICES                                      │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                     │
│  ┌─────────────────────────────────────────────────────────────────────────────┐   │
│  │                        AI LAYER (Local)                                    │   │
│  │  ┌─────────────────────────────────────────────────────────────────────┐   │   │
│  │  │                    OLLAMA SERVER (Port 11434)                      │   │   │
│  │  │                                                                     │   │   │
│  │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐ │   │   │
│  │  │  │   qwen3:8b  │  │   gpt-oss   │  │  phi4:14b   │  │ llama3:8b │ │   │   │
│  │  │  │             │  │             │  │             │  │           │ │   │   │
│  │  │  │ • 5GB Model │  │ • 4GB Model │  │ • 8GB Model │  │ • 5GB     │ │   │   │
│  │  │  │ • Chinese   │  │ • General   │  │ • Advanced  │  │ • Meta    │ │   │   │
│  │  │  │ • Fast      │  │ • Efficient │  │ • Reasoning │  │ • Popular │ │   │   │
│  │  │  └─────────────┘  └─────────────┘  └─────────────┘  └───────────┘ │   │   │
│  │  │                                                                     │   │   │
│  │  │  Features:                                                          │   │   │
│  │  │  • Model Selection via Makefile                                    │   │   │
│  │  │  • Function Calling Support                                        │   │   │
│  │  │  • Thinking Process Filtering                                      │   │   │
│  │  │  • Response Validation                                             │   │   │
│  │  └─────────────────────────────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────────────────────────┘   │
│                                                                                     │
│  ┌─────────────────────────────────────────────────────────────────────────────┐   │
│  │                       MCP LAYER (Port 8081)                                │   │
│  │  ┌─────────────────────────────────────────────────────────────────────┐   │   │
│  │  │                    MCP HTTP SERVER                                 │   │   │
│  │  │                                                                     │   │   │
│  │  │  Technology Stack:                                                  │   │   │
│  │  │  • FastAPI (Python Web Framework)                                  │   │   │
│  │  │  • Uvicorn (ASGI Server)                                          │   │   │
│  │  │  • Pydantic (Data Validation)                                     │   │   │
│  │  │  • MCP Protocol Implementation                                     │   │   │
│  │  │                                                                     │   │   │
│  │  │  Available Functions:                                               │   │   │
│  │  │  • get_sites() - List all sites                                   │   │   │
│  │  │  • get_contractor_by_phone() - Contractor lookup                  │   │   │
│  │  │  • contractor_login() - Authentication                            │   │   │
│  │  │  • contractor_checkin() - Site check-in                          │   │   │
│  │  │  • contractor_checkout() - Site check-out                        │   │   │
│  │  │  • update_expected_checkout() - Time updates                     │   │   │
│  │  │  • get_timezone_info() - AEDT timezone data                      │   │   │
│  │  └─────────────────────────────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────────────────────────┘   │
│                                                                                     │
│  ┌─────────────────────────────────────────────────────────────────────────────┐   │
│  │                      DATABASE LAYER                                        │   │
│  │  ┌─────────────────────────────────────────────────────────────────────┐   │   │
│  │  │                      MYSQL DATABASE                                │   │   │
│  │  │                                                                     │   │   │
│  │  │  Tables:                                                            │   │   │
│  │  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐   │   │   │
│  │  │  │     Sites       │  │   Contractors   │  │    Check-ins    │   │   │   │
│  │  │  │                 │  │                 │  │                 │   │   │   │
│  │  │  │ • id (PK)       │  │ • phone (PK)    │  │ • id (PK)       │   │   │   │
│  │  │  │ • name          │  │ • name          │  │ • contractor_id │   │   │   │
│  │  │  │ • address       │  │ • created_at    │  │ • site_id       │   │   │   │
│  │  │  │ • manager_name  │  │ • updated_at    │  │ • checkin_time  │   │   │   │
│  │  │  │ • manager_phone │  │                 │  │ • checkout_time │   │   │   │
│  │  │  │ • created_at    │  │                 │  │ • expected_out  │   │   │   │
│  │  │  │ • updated_at    │  │                 │  │ • reason        │   │   │   │
│  │  │  └─────────────────┘  └─────────────────┘  └─────────────────┘   │   │   │
│  │  │                                                                     │   │   │
│  │  │  Connection: MySQL Connector Python                                │   │   │
│  │  │  Environment Variables: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD     │   │   │
│  │  └─────────────────────────────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────────┐
│                              DEVELOPMENT TOOLS                                      │
├────────────────────────────────────────────────────────────────────��────────────────┤
│                                                                                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │    Makefile     │  │   Docker        │  │   Node.js       │  │    Python       │ │
│  │                 │  │                 │  │                 │  │                 │ │
│  │ • Service Mgmt  │  │ • MySQL Container│ │ • Runtime       │  │ • MCP Server    │ │
│  │ • Model Select  │  │ • Development   │  │ • Package Mgmt  │  │ • Virtual Env   │ │
│  │ • Health Check  │  │ • Port Mapping  │  │ • Build Tools   │  │ • Dependencies  │ │
│  │ • Log Monitor   │  │ • Volume Mount  │  │ • Dev Server    │  │ • FastAPI       │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
│                                                                                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   TypeScript    │  │   Tailwind CSS  │  │     Prisma      │  │      Git        │ │
│  │                 │  │                 │  │                 │  │                 │ │
│  │ • Type Safety   │  │ • Utility CSS   │  │ • ORM           │  │ • Version Ctrl  │ │
│  │ • IntelliSense  │  │ • Responsive    │  │ • Migrations    │  │ • GitHub        │ │
│  │ • Build Check   │  │ • Dark Mode     │  │ • Type Gen      │  │ • Collaboration │ │
│  │ • Error Catch   │  │ • Components    │  │ • DB Schema     │  │ • CI/CD Ready   │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagram

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│    User     │───▶│   Next.js   │───▶│   Ollama    │    │    MCP      │
│  Interface  │    │   Chat API  │    │   Server    │    │   Server    │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
       ▲                   │                   │                   │
       │                   │                   │                   │
       │                   ▼                   ▼                   ▼
       │            ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
       │            │    MCP      │    │ Function    │    │   MySQL     │
       └────────────│   Client    │◀───│ Execution   │───▶│  Database   │
                    └─────────────┘    └─────────────┘    └─────────────┘

Flow Steps:
1. User sends natural language message
2. Next.js Chat API processes request
3. Ollama generates AI response with function calls
4. MCP Client executes site management functions
5. MCP Server interacts with MySQL database
6. Results flow back through the chain
7. User receives natural language response
```

## Technology Stack Summary

### **Frontend**
- **Framework**: Next.js 15.5.4 (React 19.1.0)
- **Styling**: Tailwind CSS 4.0
- **Icons**: Lucide React
- **Language**: TypeScript 5.0

### **Backend**
- **Runtime**: Node.js
- **API**: Next.js API Routes
- **Database ORM**: Prisma
- **Validation**: Zod

### **AI Layer**
- **Server**: Ollama (Local)
- **Models**: qwen3:8b, gpt-oss, phi4:14b, llama3:8b
- **Protocol**: HTTP REST API

### **MCP Layer**
- **Framework**: FastAPI (Python)
- **Server**: Uvicorn
- **Validation**: Pydantic
- **Protocol**: MCP (Model Context Protocol)

### **Database**
- **Engine**: MySQL 8.0+
- **Connector**: mysql-connector-python
- **Container**: Docker

### **Development**
- **Build Tool**: Turbopack
- **Package Manager**: npm
- **Process Manager**: Makefile
- **Version Control**: Git + GitHub

## Port Configuration

| Service | Port | Purpose |
|---------|------|---------|
| Next.js | 3000 | Web Application |
| MCP Server | 8081 | Function Execution |
| Ollama | 11434 | AI Model Server |
| MySQL | 3306 | Database |

## Environment Variables

```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password
DB_NAME=site_checkin

# External Services
OLLAMA_URL=http://localhost:11434
MCP_SERVER_URL=http://localhost:8081

# Application URLs
NEXT_PUBLIC_BASE_URL=http://localhost:3000
NEXTAUTH_URL=http://localhost:3000

# AI Model Configuration
OLLAMA_MODEL=qwen3:8b

# Authentication & Security
NEXTAUTH_SECRET=your-secret-key-here
JWT_SECRET=your-jwt-secret-here
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```