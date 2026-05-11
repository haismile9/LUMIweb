import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const prisma = new PrismaClient();

async function main() {
  const cartId = process.argv[2];
  if (!cartId) {
    const allCarts = await prisma.cart.findMany({
      include: {
        _count: { select: { items: true } },
        items: true,
      }
    });
    console.log('All Carts:', JSON.stringify(allCarts, null, 2));
    return;
  }

  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      items: true,
    },
  });

  console.log(JSON.stringify(cart, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
