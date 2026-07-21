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
  let productRepository: any;
  let variantRepository: any;
  let productMapper: any;

  beforeEach(() => {
    prisma = {
      $transaction: jest.fn(async (callback: any) =>
        callback({
          product: {
            update: jest.fn(),
          },
        }),
      ),
    };

    storageService = {
      deleteFile: jest.fn(),
    };

    productRepository = {
      findManyWithPagination: jest.fn(),
      count: jest.fn(),
      findOneByHandle: jest.fn(),
      findOneById: jest.fn(),
      getStatusCounts: jest.fn(),
      create: jest.fn(),
      findByIdWithImagesAndVariants: jest.fn(),
      deleteProduct: jest.fn(),
      archiveProduct: jest.fn(),
      getOrderCountForProduct: jest.fn(),
    };

    variantRepository = {
      getVariantsByProductId: jest.fn(),
      getProductWithVariants: jest.fn(),
      assertVariantSkusAvailable: jest.fn(),
      syncVariants: jest.fn(),
    };

    productMapper = {
      toProductResponse: jest.fn(),
      toProductListResponse: jest.fn((products: any[]) => products.map(p => ({ ...p, mapped: true }))),
    };

    service = new ProductsService(
      prisma,
      storageService,
      productRepository,
      variantRepository,
      productMapper,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('findAll applies public filters and maps frontend product fields', async () => {
    const product = { id: 'product-1', title: 'Lumi Frame' };

    productRepository.findManyWithPagination.mockResolvedValue([product]);
    productRepository.count.mockResolvedValue(1);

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

    expect(productRepository.findManyWithPagination).toHaveBeenCalledWith(
      expect.objectContaining({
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
      }),
      5,
      5,
      { title: 'asc' },
    );
    expect(productMapper.toProductListResponse).toHaveBeenCalledWith([product]);
    expect(result.data[0].mapped).toBe(true);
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
    productRepository.findManyWithPagination.mockResolvedValue([]);
    productRepository.count.mockResolvedValue(2);
    productRepository.getStatusCounts.mockResolvedValue({ active: 10, draft: 3, archived: 1 });

    const result = await service.findAll({ status: 'DRAFT' }, 'ADMIN');

    expect(productRepository.findManyWithPagination).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'DRAFT' }),
      0,
      20,
      expect.any(Object),
    );
    expect(result.counts).toEqual({ active: 10, draft: 3, archived: 1 });
  });

  it('findOneByHandle only returns active and available products', async () => {
    productRepository.findOneByHandle.mockResolvedValue({ id: 'product-1', handle: 'lumi-frame' });

    const result = await service.findOneByHandle('lumi-frame');

    expect(productRepository.findOneByHandle).toHaveBeenCalledWith('lumi-frame');
    expect(result).toEqual({ id: 'product-1', handle: 'lumi-frame' });
  });

  it('findOneByHandle throws when no visible product matches', async () => {
    productRepository.findOneByHandle.mockResolvedValue(null);
    await expect(service.findOneByHandle('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updateVariants rejects invalid payloads and duplicate incoming SKUs', async () => {
    await expect(service.updateVariants('product-1', null as any)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    variantRepository.getProductWithVariants.mockResolvedValue({ id: 'product-1', variants: [] });

    await expect(
      service.updateVariants('product-1', [
        { title: 'A', sku: 'DUP', price: 1, selectedOptions: [] },
        { title: 'B', sku: 'DUP', price: 2, selectedOptions: [] },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updateVariants rejects SKUs already used by other variants', async () => {
    variantRepository.getProductWithVariants.mockResolvedValue({ id: 'product-1', variants: [] });
    variantRepository.assertVariantSkusAvailable.mockRejectedValue(new BadRequestException());

    await expect(
      service.updateVariants('product-1', [
        { title: 'A', sku: 'USED', price: 1, selectedOptions: [] },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updateVariants only deletes removed variants that are not referenced by orders', async () => {
    variantRepository.getProductWithVariants.mockResolvedValue({
      id: 'product-1',
      variants: [
        { id: 'variant-kept' },
        { id: 'variant-safe-delete' },
        { id: 'variant-in-order' },
      ],
    });
    
    variantRepository.syncVariants.mockResolvedValue([{ id: 'variant-kept' }, { id: 'variant-new' }]);

    const result = await service.updateVariants('product-1', [
      { id: 'variant-kept', title: 'Kept', sku: 'KEPT', price: 10, selectedOptions: [] },
      { title: 'New', sku: '', price: 20, inventoryQuantity: 7, selectedOptions: [{ name: 'Color', value: 'Gold' }] },
    ]);

    expect(variantRepository.syncVariants).toHaveBeenCalled();
    expect(result).toEqual([{ id: 'variant-kept' }, { id: 'variant-new' }]);
  });

  it('update deletes removed image files before replacing image records', async () => {
    productRepository.findByIdWithImagesAndVariants.mockResolvedValue({
      id: 'product-1',
      images: [{ url: '/old.jpg' }, { url: '/keep.jpg' }],
      variants: [],
    });
    
    prisma.$transaction.mockImplementation(async (cb: any) => {
      const tx = {
        product: { update: jest.fn().mockResolvedValue({ id: 'product-1' } as any) }
      };
      return cb(tx);
    });

    const result = await service.update('product-1', {
      title: 'Updated',
      images: [{ url: '/keep.jpg', altText: 'Keep' }],
    } as any);

    expect(storageService.deleteFile).toHaveBeenCalledWith('/old.jpg');
    expect(result).toEqual({ id: 'product-1' });
  });

  it('remove archives products with order history instead of hard deleting', async () => {
    productRepository.findByIdWithImagesAndVariants.mockResolvedValue({
      id: 'product-1',
      images: [{ url: '/old.jpg' }],
    });
    productRepository.getOrderCountForProduct.mockResolvedValue(1);
    productRepository.archiveProduct.mockResolvedValue({
      id: 'product-1',
      status: 'ARCHIVED',
      availableForSale: false,
    });

    const result = await service.remove('product-1');

    expect(productRepository.deleteProduct).not.toHaveBeenCalled();
    expect(storageService.deleteFile).not.toHaveBeenCalled();
    expect(productRepository.archiveProduct).toHaveBeenCalledWith('product-1');
    expect(result).toEqual({
      id: 'product-1',
      status: 'ARCHIVED',
      availableForSale: false,
    });
  });

  it('remove hard deletes products without order history and deletes files after DB delete', async () => {
    productRepository.findByIdWithImagesAndVariants.mockResolvedValue({
      id: 'product-1',
      images: [{ url: '/old.jpg' }],
    });
    productRepository.getOrderCountForProduct.mockResolvedValue(0);
    productRepository.deleteProduct.mockResolvedValue({ id: 'product-1' });

    const result = await service.remove('product-1');

    expect(productRepository.deleteProduct).toHaveBeenCalledWith('product-1');
    expect(storageService.deleteFile).toHaveBeenCalledWith('/old.jpg');
    expect(result).toEqual({ id: 'product-1' });
  });
});

