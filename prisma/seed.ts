import { PrismaClient } from '@prisma/client';

// Construct DATABASE_URL from individual environment variables
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || '3306';
const DB_NAME = process.env.DB_NAME || 'site_checkin_dev';
const DB_USER = process.env.DB_USER || 'site_user';
const DB_PASSWORD = process.env.DB_PASSWORD || 'site_password';

const DATABASE_URL = `mysql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}`;

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: DATABASE_URL
    }
  }
});

async function main() {
  // Create admin user using environment variables
  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  
  await prisma.admin.upsert({
    where: { username: adminUsername },
    update: {},
    create: {
      username: adminUsername,
      password: adminPassword,
      name: 'Administrator',
    },
  });

  // Create sample sites
  const site1 = await prisma.site.upsert({
    where: { id: 'site1' },
    update: {},
    create: {
      id: 'site1',
      name: 'Downtown Construction Site',
      address: '123 Main St, Downtown, NY 10001',
      managerName: 'John Smith',
      managerPhone: '5551234567',
    },
  });

  const site2 = await prisma.site.upsert({
    where: { id: 'site2' },
    update: {},
    create: {
      id: 'site2',
      name: 'Riverside Office Complex',
      address: '456 River Ave, Riverside, NY 10002',
      managerName: 'Sarah Johnson',
      managerPhone: '5559876543',
    },
  });

  const site3 = await prisma.site.upsert({
    where: { id: 'site3' },
    update: {},
    create: {
      id: 'site3',
      name: 'Industrial Park Warehouse',
      address: '789 Industrial Blvd, Industrial Park, NY 10003',
      managerName: 'Mike Davis',
      managerPhone: '5555551234',
    },
  });

  // Create sample contractors
  const contractor1 = await prisma.contractor.upsert({
    where: { phone: '5551111111' },
    update: {},
    create: {
      phone: '5551111111',
      name: 'Bob Wilson',
    },
  });

  const contractor2 = await prisma.contractor.upsert({
    where: { phone: '5552222222' },
    update: {},
    create: {
      phone: '5552222222',
      name: 'Alice Brown',
    },
  });

  console.log('Seed data created successfully!');
  console.log('Sample sites:', { site1, site2, site3 });
  console.log('Sample contractors:', { contractor1, contractor2 });
  console.log(`Admin credentials: ${adminUsername} / ${adminPassword}`);
  console.log('Test contractor phones: 5551111111, 5552222222');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });