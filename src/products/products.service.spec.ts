import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';

jest.mock('../storage/storage.service', () => ({
  StorageService: class StorageService {},
}));

import { ProductsService } from './products.service';
import { ProductSortType } from './dto/product-query.dto';

describe('ProductsService', () => {
  let service: ProductsService;
  let prisma: any;
  let storageService: any;

  beforeEach(() => {
    prisma = {
      product: {
        findMany: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      orderItem: {
        count: jest.fn(),
      },
      productVariant: {
        findMany: jest.fn(),
      },
      $transaction: jest.fn(async (callback: any) =>
        callback({
          product: {
            update: jest.fn(),
          },
          productVariant: {
            findMany: (jest.fn() as any).mockResolvedValue([]),
            deleteMany: jest.fn(),
            update: jest.fn(),
            create: jest.fn(),
          },
          orderItem: {
            findMany: jest.fn(),
          },
        }),
      ),
    };

    storageService = {
      deleteFile: jest.fn(),
    };

    service = new ProductsService(prisma, storageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('findAll applies public filters and maps frontend product fields', async () => {
    const product = {
      id: 'product-1',
      title: 'Lumi Frame',
      currencyCode: 'VND',
      images: [{ id: 'image-1', url: '/frame.jpg', position: 0 }],
      variants: [
        { id: 'variant-1', title: 'Gold', price: 250000 },
        { id: 'variant-2', title: 'Black', price: 180000 },
      ],
    };

    prisma.product.findMany.mockResolvedValue([product]);
    prisma.product.count.mockResolvedValue(1);

    const result = await service.findAll({
      page: 2,
      limit: 5,
      sort: ProductSortType.TITLE_ASC,
      q: 'frame',
      categoryId: 'category-1',
      minPrice: 100000,
      maxPrice: 300000,
      tags: 'new, eyewear',
      isFeatured: true,
      status: 'DRAFT',
    });

    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'ACTIVE',
          OR: [
            { title: { contains: 'frame', mode: 'insensitive' } },
            { description: { contains: 'frame', mode: 'insensitive' } },
            { productType: { contains: 'frame', mode: 'insensitive' } },
          ],
          categoryId: 'category-1',
          isFeatured: true,
          tags: { hasSome: ['new', 'eyewear'] },
          variants: {
            some: {
              price: {
                gte: 100000,
                lte: 300000,
              },
            },
          },
        },
        skip: 5,
        take: 5,
        orderBy: { title: 'asc' },
      }),
    );
    expect(result.data[0].featuredImage).toEqual(product.images[0]);
    expect(result.data[0].priceRange.minVariantPrice).toEqual({
      amount: '180000',
      currencyCode: 'VND',
    });
    expect(result.pagination).toEqual({
      total: 1,
      page: 2,
      limit: 5,
      totalPages: 1,
      hasNext: false,
      hasPrev: true,
    });
    expect(result.counts).toBeUndefined();
  });

  it('findAll lets admin filter by status and returns status counts', async () => {
    prisma.product.findMany.mockResolvedValue([]);
    prisma.product.count.mockResolvedValue(2);
    prisma.product.groupBy.mockResolvedValue([
      { status: 'ACTIVE', _count: { _all: 10 } },
      { status: 'DRAFT', _count: { _all: 3 } },
      { status: 'ARCHIVED', _count: { _all: 1 } },
    ]);

    const result = await service.findAll({ status: 'DRAFT' }, 'ADMIN');

    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'DRAFT' },
      }),
    );
    expect(result.counts).toEqual({ active: 10, draft: 3, archived: 1 });
  });

  it('findOneByHandle only returns active and available products', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 'product-1', handle: 'lumi-frame' });

    const result = await service.findOneByHandle('lumi-frame');

    expect(prisma.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          handle: 'lumi-frame',
          status: 'ACTIVE',
          availableForSale: true,
        },
      }),
    );
    expect(result).toEqual({ id: 'product-1', handle: 'lumi-frame' });
  });

  it('findOneByHandle throws when no visible product matches', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(service.findOneByHandle('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updateVariants rejects invalid payloads and duplicate incoming SKUs', async () => {
    await expect(service.updateVariants('product-1', null as any)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    prisma.product.findUnique.mockResolvedValue({ id: 'product-1', variants: [] });

    await expect(
      service.updateVariants('product-1', [
        { title: 'A', sku: 'DUP', price: 1, selectedOptions: [] },
        { title: 'B', sku: 'DUP', price: 2, selectedOptions: [] },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updateVariants rejects SKUs already used by other variants', async () => {
    prisma.product.findUnique.mockResolvedValue({ id: 'product-1', variants: [] });
    const tx = {
      productVariant: {
        findMany: (jest.fn() as any).mockResolvedValue([{ sku: 'USED' }]),
        deleteMany: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      orderItem: {
        findMany: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback: any) => callback(tx));

    await expect(
      service.updateVariants('product-1', [
        { title: 'A', sku: 'USED', price: 1, selectedOptions: [] },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updateVariants only deletes removed variants that are not referenced by orders', async () => {
    const tx = {
      orderItem: {
        findMany: (jest.fn() as any).mockResolvedValue([
          { variantId: 'variant-in-order' },
        ]),
      },
      productVariant: {
        findMany: (jest.fn() as any).mockResolvedValue([]),
        deleteMany: jest.fn(),
        update: (jest.fn() as any).mockResolvedValue({ id: 'variant-kept' }),
        create: (jest.fn() as any).mockResolvedValue({ id: 'variant-new' }),
      },
    };
    prisma.$transaction.mockImplementation((callback: any) => callback(tx));
    prisma.product.findUnique.mockResolvedValue({
      id: 'product-1',
      variants: [
        { id: 'variant-kept' },
        { id: 'variant-safe-delete' },
        { id: 'variant-in-order' },
      ],
    });
    prisma.productVariant.findMany.mockResolvedValue([]);

    const result = await service.updateVariants('product-1', [
      { id: 'variant-kept', title: 'Kept', sku: 'KEPT ', price: 10, selectedOptions: [] },
      { title: 'New', sku: '', price: 20, inventoryQuantity: 7, selectedOptions: [{ name: 'Color', value: 'Gold' }] },
    ]);

    expect(tx.productVariant.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ['variant-safe-delete'] } },
    });
    expect(tx.productVariant.update).toHaveBeenCalledWith({
      where: { id: 'variant-kept' },
      data: expect.objectContaining({
        sku: 'KEPT',
        inventoryQuantity: 0,
        position: 0,
      }),
    });
    expect(tx.productVariant.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        productId: 'product-1',
        sku: null,
        inventoryQuantity: 7,
        position: 1,
      }),
    });
    expect(result).toEqual([{ id: 'variant-kept' }, { id: 'variant-new' }]);
  });

  it('update deletes removed image files before replacing image records', async () => {
    const tx = {
      product: {
        update: (jest.fn() as any).mockResolvedValue({ id: 'product-1' }),
      },
      productVariant: {
        findMany: (jest.fn() as any).mockResolvedValue([]),
        deleteMany: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      orderItem: {
        findMany: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback: any) => callback(tx));
    prisma.product.findUnique.mockResolvedValue({
      id: 'product-1',
      images: [{ url: '/old.jpg' }, { url: '/keep.jpg' }],
      variants: [],
    });

    const result = await service.update('product-1', {
      title: 'Updated',
      images: [{ url: '/keep.jpg', altText: 'Keep' }],
    } as any);

    expect(tx.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'product-1' },
        data: expect.objectContaining({
          title: 'Updated',
          images: {
            deleteMany: {},
            create: [{ url: '/keep.jpg', altText: 'Keep' }],
          },
        }),
      }),
    );
    expect(storageService.deleteFile).toHaveBeenCalledWith('/old.jpg');
    expect(result).toEqual({ id: 'product-1' });
  });

  it('remove archives products with order history instead of hard deleting', async () => {
    prisma.product.findUnique.mockResolvedValue({
      id: 'product-1',
      images: [{ url: '/old.jpg' }],
    });
    prisma.orderItem.count.mockResolvedValue(1);
    prisma.product.update.mockResolvedValue({
      id: 'product-1',
      status: 'ARCHIVED',
      availableForSale: false,
    });

    const result = await service.remove('product-1');

    expect(prisma.product.delete).not.toHaveBeenCalled();
    expect(storageService.deleteFile).not.toHaveBeenCalled();
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: 'product-1' },
      data: { status: 'ARCHIVED', availableForSale: false },
    });
    expect(result).toEqual({
      id: 'product-1',
      status: 'ARCHIVED',
      availableForSale: false,
    });
  });

  it('remove hard deletes products without order history and deletes files after DB delete', async () => {
    prisma.product.findUnique.mockResolvedValue({
      id: 'product-1',
      images: [{ url: '/old.jpg' }],
    });
    prisma.orderItem.count.mockResolvedValue(0);
    prisma.product.delete.mockResolvedValue({ id: 'product-1' });

    const result = await service.remove('product-1');

    expect(prisma.product.delete).toHaveBeenCalledWith({ where: { id: 'product-1' } });
    expect(storageService.deleteFile).toHaveBeenCalledWith('/old.jpg');
    expect(result).toEqual({ id: 'product-1' });
  });
});
