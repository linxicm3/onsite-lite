#!/bin/bash

echo "🚀 Setting up Site Check-in System..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Start MySQL with Docker Compose
echo "📦 Starting MySQL database..."
docker-compose up -d mysql

# Wait for MySQL to be ready
echo "⏳ Waiting for MySQL to be ready..."
sleep 10

# Check if MySQL is ready
until docker-compose exec mysql mysqladmin ping -h"localhost" --silent; do
    echo "⏳ Waiting for MySQL connection..."
    sleep 2
done

echo "✅ MySQL is ready!"

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npm run db:generate

# Push database schema
echo "📊 Setting up database schema..."
npm run db:push

# Seed the database
echo "🌱 Seeding database with sample data..."
npm run db:seed

echo "🎉 Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Start the development server: npm run dev"
echo "2. Open http://localhost:3000 in your browser"
echo "3. Access phpMyAdmin at http://localhost:8080 (root/password)"
echo ""
echo "🔑 Default credentials:"
echo "- Admin: admin / admin123"
echo "- Test contractor phones: 5551111111, 5552222222"