#!/bin/bash

# Load environment variables
if [ -f .env.local ]; then
    export $(cat .env.local | grep -v '^#' | xargs)
fi

if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Set individual database variables
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-3306}
DB_NAME=${DB_NAME:-site_checkin_dev}
DB_USER=${DB_USER:-site_user}
DB_PASSWORD=${DB_PASSWORD:-site_password}

# Export individual variables for Prisma to use
export DB_HOST
export DB_PORT
export DB_NAME
export DB_USER
export DB_PASSWORD

# Set PRISMA_DATABASE_URL for Prisma schema
export PRISMA_DATABASE_URL="mysql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"

echo "Database connection configured: mysql://${DB_USER}:***@${DB_HOST}:${DB_PORT}/${DB_NAME}"

# Execute the command passed as arguments
exec "$@"