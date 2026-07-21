import { Injectable } from '@nestjs/common';
import { CollectionSortType } from '../dto/collection-query.dto';

@Injectable()
export class CollectionsMapper {
  formatCollection(collection: any, productCount: number) {
    return {
      ...collection,
      path: `/shop/${collection.handle}`,
      seo: {
        title: collection.seoTitle || collection.title,
        description: collection.seoDescription || collection.description,
      },
      productCount,
    };
  }

  formatProduct(product: any) {
    const featuredImage = product.images?.[0] || null;
    const variantPrices = product.variants?.map((v: any) => Number(v.price)) || [];
    
    const minPrice = variantPrices.length ? Math.min(...variantPrices) : 0;
    const maxPrice = variantPrices.length ? Math.max(...variantPrices) : 0;

    return {
      ...product,
      featuredImage: featuredImage ? {
        url: featuredImage.url,
        altText: featuredImage.altText,
        width: featuredImage.width,
        height: featuredImage.height,
        thumbhash: featuredImage.thumbhash,
      } : null,
      priceRange: {
        minVariantPrice: {
          amount: minPrice.toString(),
          currencyCode: product.currencyCode,
        },
        maxVariantPrice: {
          amount: maxPrice.toString(),
          currencyCode: product.currencyCode,
        },
      },
      seo: {
        title: product.seoTitle || product.title,
        description: product.seoDescription || product.description,
      },
    };
  }

  getSortStrategy(sort: CollectionSortType) {
    const strategies: Record<CollectionSortType, any> = {
      [CollectionSortType.COLLECTION_DEFAULT]: { position: 'asc' },
      [CollectionSortType.PRICE_ASC]:          { position: 'asc' },
      [CollectionSortType.PRICE_DESC]:         { position: 'asc' },
      [CollectionSortType.TITLE_ASC]:          { product: { title: 'asc' } },
      [CollectionSortType.CREATED]:            { addedAt: 'desc' },
    };
    return strategies[sort] || { position: 'asc' };
  }

  getMinVariantPrice(product: any) {
    const prices = product.variants?.map((v: any) => Number(v.price)) || [];
    return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY;
  }
}
