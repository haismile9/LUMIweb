'use client';

import { Product } from '@/lib/api/types';
import { useSelectedVariant } from '@/components/products/variant-selector';
import { formatPrice } from '@/lib/api/utils';

export function ProductPrice({ product }: { product: Product }) {
  const selectedVariant = useSelectedVariant(product);

  const price = selectedVariant?.price || product.priceRange.minVariantPrice;
  const compareAtPrice = selectedVariant?.compareAtPrice || product.compareAtPrice;

  return (
    <p className="flex gap-3 items-center text-lg font-semibold lg:text-xl 2xl:text-2xl max-md:mt-8">
      {formatPrice(price.amount, price.currencyCode)}
      {compareAtPrice && (
        <span className="line-through opacity-30">
          {formatPrice(compareAtPrice.amount, compareAtPrice.currencyCode)}
        </span>
      )}
    </p>
  );
}
