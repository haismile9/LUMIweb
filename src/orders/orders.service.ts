import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { OrderStatus, PaymentStatus, FulfillmentStatus } from '@prisma/client';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Tạo đơn hàng mới từ giỏ hàng
   */
  async create(dto: CreateOrderDto, userId?: string, email?: string) {
    const { 
      cartId, 
      shippingAddressId, 
      newShippingAddress, 
      paymentMethod, 
      customerNote, 
      couponCode, 
      shippingMethodCode 
    } = dto;

    // 1. Lấy thông tin giỏ hàng
    const cart = await this.prisma.cart.findFirst({
      where: {
        OR: [
          { id: cartId },
          { sessionId: cartId }
        ]
      },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: {
                  take: 1,
                  orderBy: { position: 'asc' },
                },
              },
            },
            variant: true,
          },
        },
        user: true,
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Giỏ hàng trống hoặc không tồn tại');
    }

    if (cart.status === 'CONVERTED') {
      throw new BadRequestException('Giỏ hàng này đã được thanh toán');
    }

    // 2. Kiểm tra tồn kho
    for (const item of cart.items) {
      if (item.variant.inventoryQuantity < item.quantity) {
        throw new BadRequestException(`Sản phẩm ${item.product.title} - ${item.variant.title} không đủ tồn kho`);
      }
    }

    // 3. Xử lý địa chỉ giao hàng
    let finalAddressId = shippingAddressId;
    if (newShippingAddress) {
      const address = await this.prisma.address.create({
        data: {
          ...newShippingAddress,
          userId,
        },
      });
      finalAddressId = address.id;
    }

    if (!finalAddressId) {
      throw new BadRequestException('Vui lòng cung cấp địa chỉ giao hàng');
    }

    // 4. Tính toán tổng tiền
    const subtotal = cart.items.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);
    
    let shippingCost = 0;
    let shippingMethodName = 'Giao hàng tiêu chuẩn';

    if (shippingMethodCode) {
      const method = await this.prisma.shippingMethod.findUnique({ where: { code: shippingMethodCode } });
      if (method) {
        shippingCost = Number(method.price);
        shippingMethodName = method.name;
        if (method.freeShippingThreshold && subtotal >= Number(method.freeShippingThreshold)) {
          shippingCost = 0;
        }
      }
    }
    
    // TODO: Xử lý coupon/discount
    const discount = 0; 
    const total = subtotal + shippingCost - discount;

    // 5. Tạo đơn hàng trong Transaction
    return this.prisma.$transaction(async (tx) => {
      // a. Tạo bản ghi Order
      const order = await tx.order.create({
        data: {
          orderNumber: `LUMI-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          userId,
          email: dto.email || email || cart.user?.email || (userId ? (await tx.user.findUnique({ where: { id: userId } }))?.email : '') || '',
          status: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          fulfillmentStatus: FulfillmentStatus.UNFULFILLED,
          subtotal,
          shippingCost,
          discount,
          total,
          paymentMethod,
          customerNote,
          shippingAddressId: finalAddressId,
          billingAddressId: finalAddressId, // Mặc định giống địa chỉ giao hàng
          shippingMethod: shippingMethodCode,
          shippingMethodName,
        },
      });

      // b. Tạo Order Items (Snapshot)
      for (const item of cart.items) {
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: item.productId,
            variantId: item.variantId,
            title: item.product.title,
            variantTitle: item.variant.title,
            sku: item.variant.sku,
            quantity: item.quantity,
            price: item.price,
            total: Number(item.price) * item.quantity,
            imageUrl: item.product.images?.[0]?.url,
          },
        });

        // c. Trừ tồn kho
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: {
            inventoryQuantity: {
              decrement: item.quantity,
            },
          },
        });
      }

      // d. Đánh dấu giỏ hàng đã chuyển đổi
      await tx.cart.update({
        where: { id: cart.id },
        data: { status: 'CONVERTED' },
      });

      return order;
    });
  }

  /**
   * Danh sách đơn hàng (Admin/Staff)
   */
  async findAll(query: OrderQueryDto) {
    const { page = 1, limit = 10, status, paymentStatus, search, userId } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (userId) where.userId = userId;
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
          shippingAddress: true,
          user: {
            select: { name: true, email: true, avatar: true }
          }
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Chi tiết đơn hàng
   */
  async findOne(id: string, userId?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        shippingAddress: true,
        billingAddress: true,
        user: {
          select: { id: true, name: true, email: true, phone: true, avatar: true }
        }
      },
    });

    if (!order) throw new NotFoundException('Đơn hàng không tồn tại');
    
    if (userId && order.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền xem đơn hàng này');
    }

    return order;
  }

  /**
   * Cập nhật trạng thái đơn hàng
   */
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Đơn hàng không tồn tại');

    // TODO: Gửi mail thông báo khi trạng thái thay đổi
    return this.prisma.order.update({
      where: { id },
      data: dto,
      include: {
        items: true,
        user: true,
      }
    });
  }

  /**
   * Thống kê đơn hàng (Summary)
   */
  async getSummary() {
    const [totalOrders, pendingOrders, totalRevenue] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      this.prisma.order.aggregate({
        where: { paymentStatus: PaymentStatus.PAID },
        _sum: { total: true },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      totalRevenue: totalRevenue._sum.total || 0,
    };
  }
}
