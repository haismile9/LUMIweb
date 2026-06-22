'use client';

import { PlusCircleIcon } from 'lucide-react';
import { Product, ProductVariant } from '@/lib/api/types';
import { useMemo } from 'react';
import { Button, ButtonProps } from '../ui/button';
import { useSelectedVariant } from '@/components/products/variant-selector';
import { useParams, useSearchParams } from 'next/navigation';
import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader } from '../ui/loader';
import { useCartStore } from '@/store/cart-store';
import { useAddCartItem } from '@/hooks/use-cart-query';
import { extractProductId } from '@/lib/cart-utils';
import { toast } from 'sonner';
import { getShopifyProductId } from '@/lib/api/utils';

interface AddToCartProps extends ButtonProps {
  product: Product;
  iconOnly?: boolean;
  icon?: ReactNode;
}

interface AddToCartButtonProps extends ButtonProps {
  product: Product;
  selectedVariant?: ProductVariant | null;
  iconOnly?: boolean;
  icon?: ReactNode;
  className?: string;
}

const getBaseProductVariant = (product: Product): ProductVariant => {
  return {
    id: product.id,
    title: product.title,
    availableForSale: product.availableForSale,
    selectedOptions: [],
    price: product.priceRange.minVariantPrice,
  };
};

const isVariantPurchasable = (product: Product, variant: ProductVariant) => {
  if (product.availableForSale === false || variant.availableForSale === false) return false;

  if (variant.inventoryPolicy === 'CONTINUE') return true;
  if (variant.inventoryPolicy === 'DENY') return (variant.inventoryQuantity ?? 0) > 0;

  return variant.inventoryQuantity == null || variant.inventoryQuantity > 0;
};

const getDefaultPurchasableVariant = (product: Product) => {
  return product.variants.find(variant => isVariantPurchasable(product, variant));
};

export function AddToCartButton({
  product,
  selectedVariant,
  className,
  iconOnly = false,
  icon = <PlusCircleIcon />,
  ...buttonProps
}: AddToCartButtonProps) {
  const cartId = useCartStore((state) => state.cartId);
  const { mutateAsync: addCartItem, isPending: isLoading } = useAddCartItem();

  // Resolve variant locally only for variantless products (purely synchronous)
  const resolvedVariant = useMemo(() => {
    if (selectedVariant) return selectedVariant;
    if (product.variants.length === 0) return getBaseProductVariant(product);
    if (product.variants.length === 1) return isVariantPurchasable(product, product.variants[0]) ? product.variants[0] : undefined;
    if (!product.options?.length) return getDefaultPurchasableVariant(product);
    return undefined;
  }, [selectedVariant, product]);

  const getButtonText = () => {
    if (!product.availableForSale) return 'Hết hàng';
    if (!resolvedVariant) return 'Chọn phân loại';
    return 'Thêm vào giỏ';
  };

  const isDisabled = !product.availableForSale || !resolvedVariant || isLoading;

  const handleAddToCart = async () => {
    if (!resolvedVariant || !cartId) return;

    try {
      const productId = extractProductId(product.id);
      const variantId = resolvedVariant.id !== product.id ? extractProductId(resolvedVariant.id) : null;

      const result = await addCartItem({
        cartId,
        productId,
        variantId: variantId || undefined,
        quantity: 1,
      });

      if (result?.success && result?.data) {
        toast.success('Đã thêm vào giỏ hàng');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Lỗi khi thêm vào giỏ hàng');
    }
  };

  const getLoaderSize = () => {
    const buttonSize = buttonProps.size;
    if (buttonSize === 'sm' || buttonSize === 'icon-sm' || buttonSize === 'icon') return 'sm';
    if (buttonSize === 'icon-lg') return 'default';
    if (buttonSize === 'lg') return 'lg';
    return 'default';
  };

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        handleAddToCart();
      }}
      className={className}
    >
      <Button
        type="submit"
        aria-label={!resolvedVariant ? 'Chọn phân loại' : 'Thêm vào giỏ'}
        disabled={isDisabled}
        className={iconOnly ? undefined : 'flex relative justify-between items-center w-full'}
        variant={(buttonProps as any).variant ?? 'accent'}
        {...buttonProps}
      >
        <AnimatePresence initial={false} mode="wait">
          {iconOnly ? (
            <motion.div
              key={isLoading ? 'loading' : 'icon'}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.15 }}
              className="flex justify-center items-center"
            >
              {isLoading ? <Loader size={getLoaderSize()} /> : <span className="inline-block">{icon}</span>}
            </motion.div>
          ) : (
            <motion.div
              key={isLoading ? 'loading' : getButtonText()}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex justify-center items-center w-full"
            >
              {isLoading ? (
                <Loader size={getLoaderSize()} />
              ) : (
                <div className="flex justify-between items-center w-full">
                  <span>{getButtonText()}</span>
                  <PlusCircleIcon />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Button>
    </form>
  );
}

export function AddToCart({
  product,
  className,
  iconOnly = false,
  icon = <PlusCircleIcon />,
  ...buttonProps
}: AddToCartProps) {
  const { variants } = product;
  const selectedVariant = useSelectedVariant(product);
  const pathname = useParams<{ handle?: string }>();
  const searchParams = useSearchParams();

  const hasNoVariants = variants.length === 0;
  const defaultVariantId = variants.length === 1 ? variants[0]?.id : undefined;
  const selectedVariantId = selectedVariant?.id || defaultVariantId;
  const isTargetingProduct =
    pathname.handle === product.handle || searchParams.get('pid') === getShopifyProductId(product.id);

  const resolvedVariant = useMemo(() => {
    if (hasNoVariants) return getBaseProductVariant(product);
    if (!isTargetingProduct && !defaultVariantId) {
      return product.options?.length ? undefined : getDefaultPurchasableVariant(product);
    }
    return variants.find(variant => variant.id === selectedVariantId);
  }, [hasNoVariants, product, isTargetingProduct, defaultVariantId, variants, selectedVariantId]);

  return (
    <AddToCartButton
      product={product}
      selectedVariant={resolvedVariant}
      className={className}
      iconOnly={iconOnly}
      icon={icon}
      {...buttonProps}
    />
  );
}

