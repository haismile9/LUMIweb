'use client';

import MobileMenu from './mobile-menu';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { LogoSvg } from './logo-svg';
import CartModal from '@/components/cart/modal';
import { NavItem } from '@/lib/types';
import { Collection } from '@/lib/api/types';
import { LogOut } from 'lucide-react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { logout } from '@/store/slices/authSlice';
import { persistor } from '@/store/store';

export const navItems: NavItem[] = [
  {
    label: 'trang chủ',
    href: '/',
  },
  {
    label: 'về chúng tôi',
    href: '/ve-chung-toi',
  },
  {
    label: 'cửa hàng',
    href: '/shop',
  },
  {
    label: 'đơn hàng',
    href: '/order',
  },
];

interface HeaderProps {
  collections: Collection[];
}

export function Header({ collections }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const handleLogout = async () => {
    dispatch(logout());
    await persistor.purge();
    router.push('/login');
  };

  return (
    <header className="grid fixed top-0 left-0 z-50 grid-cols-3 items-start w-full p-sides md:grid-cols-12 md:gap-sides">
      <div className="block flex-none md:hidden">
        <MobileMenu collections={collections} />
      </div>
      <Link href="/" className="md:col-span-3 xl:col-span-2" prefetch>
        <LogoSvg className="w-auto h-6 max-md:place-self-center md:w-full md:h-auto max-w-96" />
      </Link>
      <nav className="flex gap-2 justify-end items-center md:col-span-9 xl:col-span-10">
        <ul className="items-center gap-5 py-0.5 px-3 bg-background/10 rounded-sm backdrop-blur-md hidden md:flex">
          {navItems.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  'font-semibold text-base transition-colors duration-200',
                  pathname === item.href ? 'text-foreground' : 'text-foreground/50'
                )}
                prefetch
              >
                {item.label}
              </Link>
            </li>
          ))}
          {user && (
            <li>
              <Link
                href="/account"
                className={cn(
                  'font-semibold text-base transition-colors duration-200 flex items-center gap-1',
                  pathname.startsWith('/account') ? 'text-foreground' : 'text-foreground/50'
                )}
                prefetch
              >
                Tài khoản
              </Link>
            </li>
          )}
          {user && (
            <li>
              <button
                onClick={handleLogout}
                className="font-semibold text-base transition-colors duration-200 flex items-center gap-1 text-foreground/50 hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </button>
            </li>
          )}
          {!user && (
            <li>
              <Link
                href="/login"
                className={cn(
                  'font-semibold text-base transition-colors duration-200',
                  pathname === '/login' ? 'text-foreground' : 'text-foreground/50'
                )}
                prefetch
              >
                đăng nhập
              </Link>
            </li>
          )}
        </ul>
        <CartModal />
      </nav>
    </header>
  );
}

