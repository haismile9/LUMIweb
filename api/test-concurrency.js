require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const crypto = require('crypto');

async function main() {
  console.log('--- Setting up test data ---');
  // Create a product variant
  const product = await prisma.product.create({
    data: {
      title: 'Test Product',
      handle: 'test-product-' + Date.now(),
      status: 'ACTIVE',
      variants: {
        create: {
          title: 'Default',
          sku: 'TEST-SKU-' + Date.now(),
          price: 100000,
          inventoryQuantity: 10, // Start with 10
          selectedOptions: [],
        }
      }
    },
    include: { variants: true }
  });
  
  const variant = product.variants[0];

  const cancelToken = crypto.randomBytes(16).toString('hex');
  const cancelTokenHash = crypto.createHash('sha256').update(cancelToken).digest('hex');

  const order = await prisma.order.create({
    data: {
      orderNumber: 'TEST-' + Date.now(),
      email: 'test@example.com',
      status: 'PENDING',
      paymentStatus: 'PENDING',
      paymentMethod: 'sepay',
      fulfillmentStatus: 'UNFULFILLED',
      subtotal: 100000,
      shippingCost: 0,
      discount: 0,
      total: 100000,
      cancelTokenHash,
      items: {
        create: {
          productId: product.id,
          variantId: variant.id,
          title: product.title,
          variantTitle: variant.title,
          sku: variant.sku,
          quantity: 2,
          price: 100000,
          total: 200000
        }
      }
    }
  });

  const payment = await prisma.payment.create({
    data: {
      orderId: order.id,
      method: 'SEPAY',
      status: 'PENDING',
      amount: 100000,
      qrCode: 'test-qr'
    }
  });

  console.log(`Created Order ${order.id} with Payment ${payment.id}. Inventory left: ${variant.inventoryQuantity}`);

  // Deduct inventory since order was created
  await prisma.productVariant.update({
    where: { id: variant.id },
    data: { inventoryQuantity: { decrement: 2 } }
  });

  console.log('--- Simulating 4-way Concurrency Race ---');
  
  const webhookCall = async () => {
    console.log('[Webhook] Arriving...');
    return prisma.$transaction(async (tx) => {
      const result = await tx.order.updateMany({
        where: { id: order.id, status: { in: ['PENDING', 'CONFIRMED'] } },
        data: {
          paymentStatus: 'PAID',
          status: 'PROCESSING',
          transactionId: 'sepay-123',
          paidAt: new Date(),
        },
      });

      if (result.count === 0) {
        console.log('[Webhook] Lost race -> Creating ORPHANED payment');
        await tx.payment.create({
          data: {
            orderId: order.id,
            method: 'SEPAY',
            status: 'ORPHANED',
            amount: 100000,
            sepayReference: 'sepay-123',
          }
        });
        return 'ORPHANED';
      }

      console.log('[Webhook] Won race -> Updating to PAID');
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'PAID',
          sepayReference: 'sepay-123',
          paidAt: new Date(),
        },
      });
      return 'PAID';
    });
  };

  const cancelCall = async (name, reason) => {
    console.log(`[Cancel - ${name}] Arriving...`);
    return prisma.$transaction(async (tx) => {
      const currentOrder = await tx.order.findUnique({ where: { id: order.id } });
      if (!currentOrder) return 'NOT_FOUND';

      const cancelClaim = await tx.order.updateMany({
        where: {
          id: order.id,
          status: { in: ['PENDING', 'CONFIRMED'] },
          paymentStatus: 'PENDING',
        },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelReason: reason,
        }
      });

      if (cancelClaim.count !== 1) {
        console.log(`[Cancel - ${name}] Lost race`);
        return 'FAILED';
      }

      console.log(`[Cancel - ${name}] Won race -> Restoring inventory`);
      const items = await tx.orderItem.findMany({ where: { orderId: order.id } });
      for (const item of items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { inventoryQuantity: { increment: item.quantity } }
          });
        }
      }
      return 'CANCELLED';
    });
  };

  // Launch all at once
  const results = await Promise.all([
    webhookCall(),
    cancelCall('Manual', 'CUSTOMER_CANCELLED'),
    cancelCall('Cron', 'PAYMENT_EXPIRED'),
    cancelCall('Double-click', 'CUSTOMER_CANCELLED')
  ]);

  console.log('--- Race Results ---');
  console.log(results);

  // Check final state
  const finalOrder = await prisma.order.findUnique({ where: { id: order.id }, include: { payments: true } });
  const finalVariant = await prisma.productVariant.findUnique({ where: { id: variant.id } });

  console.log('--- Final State ---');
  console.log('Order Status:', finalOrder.status);
  console.log('Payment Status:', finalOrder.paymentStatus);
  console.log('Payments Count:', finalOrder.payments.length);
  const orphaned = finalOrder.payments.find(p => p.status === 'ORPHANED');
  if (orphaned) console.log('Found ORPHANED payment record!');
  
  console.log('Inventory:', finalVariant.inventoryQuantity, '(Expected 10 if cancelled, 8 if paid)');

}

main().catch(console.error).finally(() => prisma.$disconnect());
