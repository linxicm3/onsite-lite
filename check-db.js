const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Checking contractors...');
    const contractors = await prisma.contractor.findMany();
    console.log('Contractors:', contractors);
    
    console.log('\nChecking sites...');
    const sites = await prisma.site.findMany();
    console.log('Sites:', sites);
    
    console.log('\nChecking checkins...');
    const checkins = await prisma.checkin.findMany({
      include: {
        contractor: true,
        site: true
      }
    });
    console.log('Checkins:', checkins);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();