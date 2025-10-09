# Environment Variables Configuration

This document outlines all environment variables used in the Site Check-in system and how to configure them properly.

## 🔧 **Configuration Files**

### **Production**: `.env.example`
Template for production deployment with secure defaults.

### **Local Development**: `.env.local.example`
Template for local development with Docker defaults.

## 📋 **Required Environment Variables**

### **Database Configuration**
```bash
DB_HOST="localhost"              # Database host
DB_PORT="3306"                   # Database port
DB_NAME="site_checkin"           # Database name
DB_USER="your_db_user"           # Database username
DB_PASSWORD="your_db_password"   # Database password
```

### **Application URLs**
```bash
NEXT_PUBLIC_BASE_URL="http://localhost:3000"  # Next.js app URL
NEXTAUTH_URL="http://localhost:3000"          # NextAuth callback URL
```

### **External Services**
```bash
OLLAMA_URL="http://localhost:11434"    # Ollama AI server URL
MCP_SERVER_URL="http://localhost:8081" # MCP server URL
```

### **AI Model Configuration**
```bash
OLLAMA_MODEL="qwen3:8b"  # Default AI model to use
```

### **Authentication & Security**
```bash
NEXTAUTH_SECRET="your-secret-key-here"  # NextAuth encryption key
JWT_SECRET="your-jwt-secret-here"       # JWT signing key
ADMIN_USERNAME="admin"                  # Admin login username
ADMIN_PASSWORD="admin123"               # Admin login password
```

### **Environment**
```bash
NODE_ENV="development"  # Environment mode (development/production)
```

## 🚀 **Setup Instructions**

### **For Local Development:**
1. Copy the local template:
   ```bash
   cp .env.local.example .env.local
   ```

2. Update values as needed for your local setup

3. The Docker setup will use these defaults automatically

### **For Production:**
1. Copy the production template:
   ```bash
   cp .env.example .env
   ```

2. **⚠️ IMPORTANT**: Change all default passwords and secrets:
   - Generate secure `NEXTAUTH_SECRET` and `JWT_SECRET`
   - Set strong `DB_PASSWORD` and `ADMIN_PASSWORD`
   - Update URLs to match your production domains

3. Configure your hosting platform with these environment variables

## 🔒 **Security Best Practices**

### **Never commit these files:**
- `.env`
- `.env.local`
- `.env.production`

### **Always change in production:**
- `NEXTAUTH_SECRET` - Use: `openssl rand -base64 32`
- `JWT_SECRET` - Use: `openssl rand -base64 32`
- `DB_PASSWORD` - Use strong, unique password
- `ADMIN_PASSWORD` - Use strong, unique password

### **URL Configuration:**
- Use HTTPS URLs in production
- Ensure CORS is properly configured
- Use internal network URLs where possible

## 🔄 **Automatic Configuration**

The system automatically constructs database connection URLs from individual variables:
```bash
# Generated at runtime:
mysql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}
```

**No `DATABASE_URL` environment variable needed!** The connection string is built dynamically from:
- `DB_HOST` - Database server hostname
- `DB_PORT` - Database server port  
- `DB_NAME` - Database name
- `DB_USER` - Database username
- `DB_PASSWORD` - Database password

This approach provides:
- **Better security** - Individual variables instead of full connection string
- **Easier deployment** - Platform-specific variable management
- **Development flexibility** - Easy switching between environments
- **No connection string exposure** - Credentials never stored as complete URLs

## 🧪 **Testing Configuration**

Use the test script to verify your environment:
```bash
# Test all services with current environment
make test

# Check service status
make status
```

## 📝 **Environment Variable Precedence**

1. **System environment variables** (highest priority)
2. **`.env.local`** (local development)
3. **`.env`** (production)
4. **Default values in code** (fallback)

## 🔍 **Troubleshooting**

### **Common Issues:**

1. **Database connection fails:**
   - Check `DB_*` variables match your database setup
   - Verify database is running and accessible

2. **Ollama not connecting:**
   - Ensure `OLLAMA_URL` points to running Ollama instance
   - Check if the specified `OLLAMA_MODEL` is available

3. **MCP functions not working:**
   - Verify `MCP_SERVER_URL` is correct
   - Check if MCP server is running on specified port

4. **Authentication issues:**
   - Ensure `NEXTAUTH_SECRET` and `JWT_SECRET` are set
   - Check `NEXTAUTH_URL` matches your domain

### **Debug Commands:**
```bash
# Check current environment
make status

# View service logs
make logs

# Test specific service
curl $OLLAMA_URL/api/tags
curl $MCP_SERVER_URL/health
```