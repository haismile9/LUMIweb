import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductMapper {
  /**
   * Maps a raw database product (with its relations) to the standard API response format.
   * Calculates minimum price and extracts featured image.
   */
  toProductResponse(product: any) {
    if (!product) return product;
    
    const prices = product.variants?.map((v: any) => Number(v.price)) || [];
    const lowestPrice = prices.length > 0 ? Math.min(...prices) : 0;

    return {
      ...product,
      featuredImage: product.images?.[0] || null,
      priceRange: {
        minVariantPrice: {
          amount: lowestPrice.toString(),
          currencyCode: product.currencyCode || 'VND',
        },
      },
    };
  }

  /**
   * Maps a list of raw database products to the API response format.
   */
  toProductListResponse(products: any[]) {
    return products.map(product => this.toProductResponse(product));
  }
}
