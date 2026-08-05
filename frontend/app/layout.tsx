import type { Metadata } from 'next';
import { Playwrite_IE, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Toaster } from 'sonner';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { AppProvider } from '@/store/provider';
import { DebugGrid } from '@/components/debug-grid';
import { isDevelopment } from '@/lib/constants';
import { getCollections } from '@/lib/api';
import { Header } from '../components/layout/header';
import dynamic from 'next/dynamic';
import { V0Provider } from '../lib/context';
import { cn } from '../lib/utils';

const V0Setup = dynamic(() => import('@/components/v0-setup'));

const isV0 = process.env['VERCEL_URL']?.includes('vusercontent.net') ?? false;

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta-sans',
  subsets: ['latin'],
});

const playwriteIE = Playwrite_IE({
  variable: '--font-playwrite-ie',
  weight: ['100', '200', '300', '400'],
});

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lumieyewear.vn';

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    template: '%s | LUMI Eyewear',
    default: 'LUMI Eyewear | Kính mắt thời trang tinh gọn',
  },
  description: 'LUMI Eyewear - cửa hàng kính thời trang tinh gọn, hiện đại và dễ đeo mỗi ngày.',
  generator: 'v0.app',
  icons: {
    icon: '/LUMI.svg',
    shortcut: '/LUMI.svg',
    apple: '/LUMI.svg',
  },
  openGraph: {
    title: 'LUMI Eyewear',
    description: 'LUMI Eyewear - cửa hàng kính thời trang tinh gọn, hiện đại và dễ đeo mỗi ngày.',
    type: 'website',
    siteName: 'LUMI Eyewear',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LUMI Eyewear',
    description: 'LUMI Eyewear - cửa hàng kính thời trang tinh gọn, hiện đại và dễ đeo mỗi ngày.',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const collections = await getCollections();

  return (
    <html lang="vi">
      <body
        className={cn(plusJakartaSans.variable, playwriteIE.variable, 'antialiased min-h-screen', { 'is-v0': isV0 })}
        suppressHydrationWarning
      >
        <V0Provider isV0={isV0}>
          <AppProvider>
            <NuqsAdapter>
              <main data-vaul-drawer-wrapper="true">
                <Header collections={collections} />
                {children}
              </main>
              {isDevelopment && <DebugGrid />}
              <Toaster closeButton position="bottom-right" />
            </NuqsAdapter>
          </AppProvider>
          {isV0 && <V0Setup />}
        </V0Provider>
      </body>
    </html>
  );
}

