# Site Check-in System

A Next.js web application for managing contractor site check-ins with separate contractor and admin portals.

## Features

### Contractor Portal
- Mobile-friendly login using phone number
- Site selection interface
- Safety assessment questionnaire with required questions
- Expected checkout time setting during check-in process
- Check-in time recording with expected checkout
- Actual checkout when leaving the site
- Mobile-optimized UI

### Admin Portal
- Dashboard with site and check-in statistics
- View all sites and their check-in records
- Manual contractor checkout capability
- Add new sites
- Real-time check-in monitoring

### MCP Server (AI Integration)
- **Site Information**: Query all sites and detailed site information
- **Check-in Data**: Retrieve check-in records with filtering options
- **Contractor Management**: Check out contractors and update checkout times
- **Real-time Access**: Direct database integration for live data
- **Kiro IDE Integration**: Pre-configured for seamless AI assistance

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: MySQL with Prisma ORM
- **Icons**: Lucide React
- **Date Handling**: date-fns
- **Development**: Docker Compose for MySQL
- **AI Integration**: Python MCP Server with uvx

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Docker and Docker Compose (for MySQL database)

### Quick Setup

1. Navigate to the project directory:
```bash
cd site-checkin
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment variables:
```bash
cp .env.example .env.local
# Update .env.local with your database credentials:
# DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
```

4. Run the setup script (starts MySQL, sets up database, seeds data):
```bash
npm run setup
```

5. Start the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

### Manual Setup (Alternative)

If you prefer manual setup or have your own MySQL instance:

1. Start MySQL database:
```bash
npm run docker:up
```

2. Set up the database:
```bash
npm run db:setup
```

3. Start the development server:
```bash
npm run dev
```

### Database Management

- **View database**: `npm run db:studio` (opens Prisma Studio)
- **Reset database**: `npm run db:reset`
- **Access phpMyAdmin**: http://localhost:8080 (root/password)

## Environment Variables

The application uses the following environment variables:

### Database
- `DB_HOST`: Database host (default: "localhost")
- `DB_PORT`: Database port (default: "3306")
- `DB_NAME`: Database name (default: "site_checkin_dev")
- `DB_USER`: Database username (default: "site_user")
- `DB_PASSWORD`: Database password (default: "site_password")

### Authentication
- `ADMIN_USERNAME`: Admin login username (default: "admin")
- `ADMIN_PASSWORD`: Admin login password (default: "admin123")
- `JWT_SECRET`: Secret key for JWT tokens
- `NEXTAUTH_SECRET`: NextAuth secret key
- `NEXTAUTH_URL`: Application URL (default: "http://localhost:3000")

### Environment Files
- `.env.local`: Local development (not committed)
- `.env.example`: Template file (committed)
- `.env`: Production environment (not committed)
- `.env.production.example`: Production template

### Database Configuration
The application constructs the MySQL connection string from individual environment variables:
- **Development**: Uses Docker Compose with predefined credentials
- **Production**: Configure each variable separately for better security
- **Connection String**: Automatically built as `mysql://DB_USER:DB_PASSWORD@DB_HOST:DB_PORT/DB_NAME`

## Usage

### Admin Access
- URL: `/admin`
- Username: `admin` (configurable via `ADMIN_USERNAME` env var)
- Password: `admin123` (configurable via `ADMIN_PASSWORD` env var)

### Contractor Access
- URL: `/contractor`
- Test phone numbers: `5551111111`, `5552222222`

### Sample Sites
The seed script creates three sample sites:
1. Downtown Construction Site
2. Riverside Office Complex  
3. Industrial Park Warehouse

## Database Schema

### Sites
- ID, name, address
- Site manager name and phone number
- Creation/update timestamps

### Contractors
- ID, phone number (unique), optional name
- Creation/update timestamps

### Check-ins
- ID, contractor ID, site ID
- Check-in time, expected checkout time, actual checkout time
- Status (checked_in/checked_out)
- Creation/update timestamps

### Admins
- ID, username (unique), password, name

## API Endpoints

### Contractor APIs
- `POST /api/contractor/login` - Login with phone number
- `POST /api/contractor/checkin` - Check in to a site
- `GET /api/contractor/checkin/[id]` - Get check-in details
- `POST /api/contractor/checkout/[id]` - Check out from site

### Admin APIs
- `POST /api/admin/login` - Admin login
- `GET /api/admin/sites` - Get all sites with stats
- `POST /api/admin/sites` - Create new site
- `GET /api/admin/checkins/recent` - Get recent check-ins
- `POST /api/admin/checkins/[id]/checkout` - Manual checkout

### General APIs
- `GET /api/sites` - Get all sites
- `GET /api/sites/[id]` - Get specific site

## Mobile Optimization

The application is fully responsive and optimized for mobile devices:
- Touch-friendly interface
- Large buttons and form elements
- Optimized layouts for small screens
- Fast loading and minimal data usage

## Security Features

- Phone number validation
- Same-day checkout enforcement
- Duplicate check-in prevention
- Admin authentication
- Input sanitization

## Development

### Database Management
```bash
# Start/stop MySQL
npm run docker:up
npm run docker:down

# Reset database
npm run db:reset

# View database
npm run db:studio

# Generate Prisma client after schema changes
npx prisma generate
```

### MCP Server
The Python MCP server runs automatically via uvx when configured in Kiro IDE. No manual server management required.

### Building for Production
```bash
npm run build
npm start
```

## Deployment

The application can be deployed to any platform that supports Next.js:
- Vercel (recommended)
- Netlify
- Railway
- Docker

For production deployment:
1. Set up a production MySQL database
2. Configure environment variables in your hosting platform
3. Configure individual database environment variables (`DB_HOST`, `DB_USER`, etc.)
4. Set secure values for `JWT_SECRET`, `NEXTAUTH_SECRET`
5. Implement proper password hashing for admin accounts
6. Add rate limiting and security headers
7. Enable SSL/TLS for database connections

## MCP Server Integration

The Site Check-in System includes a Model Context Protocol (MCP) server that enables AI assistants to interact with the system programmatically.

### Available MCP Tools

1. **`get_sites`** - Retrieve all sites with statistics
2. **`get_site_details`** - Get detailed site information and recent check-ins
3. **`get_checkins`** - Query check-in records with filtering options
4. **`checkout_contractor`** - Check out contractors from sites
5. **`update_checkout_time`** - Modify expected checkout times

### Kiro IDE Integration

The MCP server is pre-configured for Kiro IDE. After starting the application:

1. The MCP server configuration is automatically available in `.kiro/settings/mcp.json`
2. Read operations are auto-approved for convenience
3. Write operations require user confirmation for security

### Example AI Interactions

- "Show me all active check-ins at the Downtown Construction Site"
- "Check out contractor with phone number 555-1234"
- "Update the expected checkout time for John to 6 PM"
- "What sites have the most check-ins today?"

### Security & Permissions

- **Read Operations**: Auto-approved (get_sites, get_site_details, get_checkins)
- **Write Operations**: Require user approval (checkout_contractor, update_checkout_time)
- **Database Access**: Uses same connection and permissions as main application
- **Environment**: Inherits all environment variables from parent application

## License

This project is for demonstration purposes.