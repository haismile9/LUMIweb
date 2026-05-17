'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { navItems } from './index';
import { SidebarLinks } from '../sidebar/product-sidebar-links';
import { ShopLinks } from '../shop-links';
import { Collection } from '@/lib/api/types';
import { useBodyScrollLock } from '@/lib/hooks/use-body-scroll-lock';
import { Menu } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useCartStore } from '@/store/cart-store';
import { authApi } from '@/lib/api-client';
import { useCallback } from 'react';


interface MobileMenuProps {
  collections: Collection[];
}

export default function MobileMenu({ collections }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const clearCart = useCartStore((state) => state.clearCart);
  const openMobileMenu = () => setIsOpen(true);
  const closeMobileMenu = () => setIsOpen(false);

  // Lock body scroll when menu is open
  useBodyScrollLock(isOpen);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setIsOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen]);

  // Close menu when route changes
  useEffect(() => {
    closeMobileMenu();
  }, [pathname]);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await authApi.logout();
    } catch (err) {
      console.warn('Server logout failed', err);
    }

    // Clear client state
    clearCart();
    logout();

    try {
      localStorage.removeItem('lumi_cart_id');
      localStorage.removeItem('cartId');
      localStorage.removeItem('user');
    } catch (e) {
      console.warn('Error removing localStorage keys during logout', e);
    }

    try {
      closeMobileMenu();
      router.push('/login');
    } finally {
      // MobileMenu also stays mounted on some navigations; reset flag.
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, logout, clearCart, router]);

  return (
    <>
      <Button
        onClick={openMobileMenu}
        aria-label="Open mobile menu"
        variant="secondary"
        size="sm"
        className="md:hidden"
      >
      <Menu className="ml-2" />
      </Button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="fixed inset-0 z-50 bg-foreground/30"
              onClick={closeMobileMenu}
              aria-hidden="true"
            />

            {/* Panel */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="fixed top-0 bottom-0 left-0 flex w-full md:w-[400px] p-modal-sides z-50"
            >
              <div className="flex flex-col p-3 w-full rounded bg-muted md:p-4">
                <div className="flex justify-between items-baseline pl-2 mb-10">
                  <Button size="sm" variant="ghost" aria-label="Close cart" onClick={closeMobileMenu}>
                    Đóng
                  </Button>
                </div>

                <nav className="grid grid-cols-2 gap-y-4 gap-x-6 mb-10">
                  {navItems.map(item => (
                    <Button
                      key={item.href}
                      size="sm"
                      variant="secondary"
                      onClick={closeMobileMenu}
                      className="justify-start bg-background/50"
                      asChild
                    >
                      <Link href={item.href} prefetch>
                        {item.label}
                      </Link>
                    </Button>
                  ))}
                </nav>

                <ShopLinks label="Danh mục" collections={collections} />

                <div className="mt-auto mb-6 text-sm leading-tight opacity-50">
                  <p className="italic">Refined. Minimal. Never boring.</p>
                  <div className="mt-5">
                    <p>Furniture that speaks softly, but stands out loud.</p>
                    <p>Clean lines, crafted with wit.</p>
                    <p>Elegance with a wink — style first</p>
                  </div>
                </div>
                <SidebarLinks className="gap-2 w-full" />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

