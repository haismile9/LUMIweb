import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { getCollection, getProduct, getProducts } from '@/lib/api';
import { HIDDEN_PRODUCT_TAG } from '@/lib/constants';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import Link from 'next/link';
import { AddToCart, AddToCartButton } from '@/components/cart/add-to-cart';
import { storeCatalog } from '@/lib/api/constants';
import Prose from '@/components/prose';
import { formatPrice } from '@/lib/api/utils';
import { Suspense } from 'react';
import { cn } from '@/lib/utils';
import { PageLayout } from '@/components/layout/page-layout';
import { VariantSelectorSlots } from './components/variant-selector-slots';
import { MobileGallerySlider } from './components/mobile-gallery-slider';
import { DesktopGallery } from './components/desktop-gallery';
import { WishlistButton } from '@/components/products/wishlist-button';
import { ProductPrice } from './components/product-price';

// Generate static params for all products at build time
export async function generateStaticParams() {
  try {
    const products = await getProducts({ limit: 100 }); // Get first 100 products

    return products.map(product => ({
      handle: product.handle,
    }));
  } catch (error) {
    console.error('Error generating static params for products:', error);
    return [];
  }
}

// Enable ISR with 10 seconds revalidation for fresh product data
export const revalidate = 60;

export async function generateMetadata(props: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const params = await props.params;
  const product = await getProduct(params.handle);

  if (!product) return notFound();

  const { url, width, height, altText: alt } = product.featuredImage || {};
  const indexable = !product.tags.includes(HIDDEN_PRODUCT_TAG);

  const title = product.seo?.title || product.title;
  const description = product.seo?.description || product.description || `Mua ${product.title} chính hãng tại LUMI Eyewear. Kính thời trang chất lượng, dễ đeo mỗi ngày.`;

  return {
    title: title,
    description: description,
    robots: {
      index: indexable,
      follow: indexable,
      googleBot: {
        index: indexable,
        follow: indexable,
      },
    },
    alternates: {
      canonical: `/product/${product.handle}`,
    },
    openGraph: {
      title: title,
      description: description,
      url: `/product/${product.handle}`,
      type: 'website',
      images: url
        ? [
            {
              url,
              width: width || 800,
              height: height || 800,
              alt: alt || title,
            },
          ]
        : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: url ? [url] : [],
    },
  };
}

export default async function ProductPage(props: { params: Promise<{ handle: string }> }) {
  const params = await props.params;
  const product = await getProduct(params.handle);

  if (!product) return notFound();

  // Get collection by category handle if available (product.category has handle field)
  const collection = product.category?.handle ? await getCollection(product.category.handle) : null;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.seo?.description || product.description || '',
    image: product.featuredImage.url,
    offers: {
      '@type': 'AggregateOffer',
      availability: product.availableForSale ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      priceCurrency: product.currencyCode,
      highPrice: product.priceRange.maxVariantPrice.amount,
      lowPrice: product.priceRange.minVariantPrice.amount,
    },
  };

  const [rootParentCategory] = collection?.parentCategoryTree.filter(
    (c: any) => c.id !== storeCatalog.rootCategoryId
  ) ?? [undefined];

  const hasVariants = product.variants.length > 1;
  const hasEvenOptions = product.options.length % 2 === 0;

  return (
    <PageLayout className="bg-muted">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd),
        }}
      />

      <div className="flex flex-col md:grid md:grid-cols-12 md:gap-sides min-h-max">
        {/* Mobile Gallery Slider */}
        <div className="md:hidden col-span-full h-[60vh] min-h-[400px]">
          <Suspense fallback={null}>
            <MobileGallerySlider product={product} />
          </Suspense>
        </div>

        <div className="flex sticky top-0 flex-col col-span-5 2xl:col-span-4 max-md:col-span-full md:h-screen min-h-max max-md:p-sides md:pl-sides md:pt-top-spacing max-md:static">
          <div className="col-span-full">
            <div className="flex justify-between items-center col-span-full">
              <Breadcrumb>
                <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/shop" prefetch>
                      Shop
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {rootParentCategory && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <Link href={`/shop/${rootParentCategory.id}`} prefetch>
                          {rootParentCategory.name}
                        </Link>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                  </>
                )}
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{product.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
              </Breadcrumb>
              <WishlistButton 
                productId={product.id} 
                size="icon" 
                variant="ghost"
                className="shrink-0 -mr-2"
              />
            </div>

            <div className="flex flex-col col-span-full gap-4 md:mb-10 max-md:order-2">
              <div className="flex flex-col grid-cols-2 px-3 py-2 rounded-md bg-popover md:grid md:gap-x-4 md:gap-y-10 place-items-baseline">
                <div className="flex justify-between items-start w-full gap-4">
                  <h1 className="text-lg font-semibold lg:text-xl 2xl:text-2xl text-balance max-md:mb-4">
                    {product.title}
                  </h1>
                </div>
                {product.description && (
                  <p className="text-sm font-medium text-foreground leading-relaxed">{product.description}</p>
                )}
                <Suspense fallback={
                  <p className="flex gap-3 items-center text-lg font-semibold lg:text-xl 2xl:text-2xl max-md:mt-8">
                    {formatPrice(
                      product.priceRange.minVariantPrice.amount,
                      product.priceRange.minVariantPrice.currencyCode
                    )}
                    {product.compareAtPrice && (
                      <span className="line-through opacity-30">
                        {formatPrice(product.compareAtPrice.amount, product.compareAtPrice.currencyCode)}
                      </span>
                    )}
                  </p>
                }>
                  <ProductPrice product={product} />
                </Suspense>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Suspense fallback={<VariantSelectorSlots product={product} fallback />}>
                  <VariantSelectorSlots product={product} />
                </Suspense>

                <div className={cn('flex gap-2', {
                  'col-span-full': !hasVariants || hasEvenOptions,
                })}>
                  <Suspense
                    fallback={
                      <AddToCartButton
                        className="flex-1"
                        product={product}
                        size="lg"
                        variant="default"
                      />
                    }
                  >
                    <AddToCart
                      product={product}
                      size="lg"
                      className="flex-1"
                      variant="default"
                    />
                  </Suspense>
                </div>
              </div>
            </div>
          </div>

          <Prose
            className="col-span-full mb-auto opacity-70 max-md:order-3 max-md:my-6"
            html={product.descriptionHtml}
          />
        </div>

        {/* Desktop Gallery */}
        <div className="hidden overflow-y-auto relative col-span-7 col-start-6 w-full md:block">
          <Suspense fallback={null}>
            <DesktopGallery product={product} />
          </Suspense>
        </div>
      </div>
    </PageLayout>
  );
}
