'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { 
  User, 
  ShoppingBag, 
  MapPin, 
  Heart, 
  Star, 
  Settings, 
  Monitor,
  LogOut,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useCartStore } from '@/store/cart-store';
import { authApi } from '@/lib/api-client';
import wishlistActiveIcon from '@/components/icons/Y2k/Wishlist-on.png';

const accountLinks = [
  {
    title: 'Thông tin cá nhân',
    href: '/account',
    icon: User,
  },
  {
    title: 'Lịch sử đơn hàng',
    href: '/account/orders',
    icon: ShoppingBag,
  },
  {
    title: 'Địa chỉ đã lưu',
    href: '/account/addresses',
    icon: MapPin,
  },
  {
    title: 'Sản phẩm yêu thích',
    href: '/account/wishlist',
    icon: wishlistActiveIcon,
  },
  {
    title: 'Đánh giá sản phẩm',
    href: '/account/reviews',
    icon: Star,
  },
];

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const clearCart = useCartStore((state) => state.clearCart);

  const handleLogout = async () => {
    if (isAuthenticated) {
      try {
        await authApi.logout();
      } catch (error) {
        console.error('Logout error:', error);
      }
    }
    
    // Clear Zustand state
    clearCart();
    logout();

    // Clear persisted storage and other local keys
    try {
      localStorage.removeItem('user');
      localStorage.removeItem('lumi_cart_id');
      localStorage.removeItem('cartId');
    } catch (e) {
      console.warn('Error clearing persisted storage on logout', e);
    }

    // Redirect to login
    router.push('/login');
  };

  const getInitial = (name: string) => {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return parts[parts.length - 1].charAt(0).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-16 pb-10">
      <div className="container mx-auto px-4 py-8">

        <div className="grid gap-6 lg:grid-cols-[300px_1fr] items-start">
          {/* Sidebar */}
          <aside className="space-y-4">
            {/* Top Card: User Info */}
            <div className="rounded-xl border bg-white p-5 flex flex-col shadow-sm">
              <div className="flex-1 overflow-hidden mb-2">
                <h3 className="font-semibold text-xl truncate text-primary">{user?.name || 'Chưa cập nhật'}</h3>
                <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
              </div>
            </div>

            {/* Menu Nav */}
            <nav className="flex flex-col rounded-xl border bg-white overflow-hidden shadow-sm">
              {accountLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href || (link.href !== '/account' && pathname.startsWith(link.href));
                const isImage = typeof Icon === 'object' && Icon !== null && 'src' in Icon;
                
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'flex items-center justify-between px-4 py-4 text-sm transition-colors border-b last:border-b-0',
                      isActive
                        ? 'bg-gray-50 font-semibold text-foreground'
                        : 'font-medium text-foreground hover:bg-gray-50'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {isImage ? (
                        <Image src={Icon} alt={link.title} width={20} height={20} className="h-5 w-5" />
                      ) : (
                        <Icon className="h-5 w-5" />
                      )}
                      {link.title}
                    </div>
                    <ChevronRight className="h-4 w-4 opacity-40" />
                  </Link>
                );
              })}
              
              <Button
                variant="ghost"
                className="w-full justify-between px-4 py-4 h-auto font-medium text-foreground hover:bg-gray-50 rounded-none border-t"
                onClick={handleLogout}
              >
                <div className="flex items-center gap-3">
                  <LogOut className="h-5 w-5" />
                  Đăng xuất
                </div>
                <ChevronRight className="h-4 w-4 opacity-40" />
              </Button>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="min-h-[400px]">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

