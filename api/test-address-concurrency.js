require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('--- Setting up test data ---');
  // Create a mock user
  const user = await prisma.user.create({
    data: {
      email: 'testaddress-' + Date.now() + '@example.com',
      name: 'Test User'
    }
  });
  
  // Create two addresses initially non-default
  const addressA = await prisma.address.create({
    data: {
      userId: user.id,
      name: 'Address A',
      address1: '123 Street A',
      city: 'City A',
      isDefault: false
    }
  });

  const addressB = await prisma.address.create({
    data: {
      userId: user.id,
      name: 'Address B',
      address1: '456 Street B',
      city: 'City B',
      isDefault: false
    }
  });

  console.log(`Created User ${user.id}`);
  console.log(`Created Address A ${addressA.id}`);
  console.log(`Created Address B ${addressB.id}`);

  console.log('--- Simulating Concurrency Race to set default ---');
  
  const setDefaultCall = async (addressId, name) => {
    console.log(`[SetDefault - ${name}] Arriving...`);
    return prisma.$transaction(async (tx) => {
      // Logic replicated from AddressesService
      await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
      return tx.address.update({ where: { id: addressId }, data: { isDefault: true } });
    });
  };

  // Launch both at once to set different addresses as default
  const results = await Promise.all([
    setDefaultCall(addressA.id, 'A'),
    setDefaultCall(addressB.id, 'B')
  ]);

  console.log('--- Race Results ---');
  console.log(results.map(r => r.name + ' default: ' + r.isDefault));

  // Check final state
  const finalAddresses = await prisma.address.findMany({ where: { userId: user.id, isDefault: true } });

  console.log('--- Final State ---');
  console.log('Number of default addresses:', finalAddresses.length);
  if (finalAddresses.length === 1) {
    console.log('SUCCESS: Only one default address exists:', finalAddresses[0].name);
  } else {
    console.log('FAILED: Concurrency issue! Found multiple or zero default addresses');
  }

}

main().catch(console.error).finally(() => prisma.$disconnect());
