import { Metadata } from 'next';
import { getCollection, getCollections } from '@/lib/api';
import { notFound } from 'next/navigation';
import ProductList from '../components/product-list';

// Generate static params for all collections at build time
export async function generateStaticParams() {
  try {
    const collections = await getCollections();

    return collections.map(collection => ({
      collection: collection.handle,
    }));
  } catch (error) {
    console.error('Error generating static params:', error);
    return [];
  }
}

// Enable ISR with 1 minute revalidation
export const revalidate = 60;

export async function generateMetadata(props: { params: Promise<{ collection: string }> }): Promise<Metadata> {
  const params = await props.params;
  const collection = await getCollection(params.collection);

  if (!collection) return notFound();

  const title = collection.seo?.title || collection.title;
  const description = collection.seo?.description || collection.description || `Xem các sản phẩm ${collection.title} chất lượng tại LUMI Eyewear`;

  return {
    title: title,
    description: description,
    alternates: {
      canonical: `/shop/${collection.handle}`,
    },
    openGraph: {
      title: title,
      description: description,
      url: `/shop/${collection.handle}`,
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: title,
      description: description,
    },
  };
}

export default async function ShopCategory(props: {
  params: Promise<{ collection: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await props.params;
  const searchParams = await props.searchParams;

  return <ProductList collection={params.collection} searchParams={searchParams} />;
}
