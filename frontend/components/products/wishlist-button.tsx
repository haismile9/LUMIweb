'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { wishlistApi } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';
import { useRouter } from 'next/navigation';
import wishlistActiveIcon from '@/components/icons/Y2k/Wishlist-on.png';
import wishlistInactiveIcon from '@/components/icons/Y2k/Wishlist-off.png';

interface WishlistButtonProps {
  productId: string;
  className?: string;
  size?: 'sm' | 'default' | 'lg' | 'icon';
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  showText?: boolean;
}

export function WishlistButton({ 
  productId, 
  className, 
  size = 'icon',
  variant = 'ghost',
  showText = false 
}: WishlistButtonProps) {
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [loading, setLoading] = useState(false);
  const user = useAuthStore((state) => state.user);
  const router = useRouter();

  useEffect(() => {
    if (user) {
      checkWishlistStatus();
    } else {
      setIsInWishlist(false);
    }
  }, [productId, user]);

  const checkWishlistStatus = async () => {
    try {
      const response = await wishlistApi.check(productId) as { inWishlist: boolean };
      setIsInWishlist(response.inWishlist || false);
    } catch (error: any) {
      // Silently handle authentication errors (expected for guests)
      if (error?.message?.includes('token') || error?.message?.includes('Unauthorized')) {
        setIsInWishlist(false);
        return;
      }
      console.error('Error checking wishlist:', error);
    }
  };

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      router.push('/login');
      return;
    }

    setLoading(true);

    try {
      if (isInWishlist) {
        await wishlistApi.remove(productId);
        setIsInWishlist(false);
      } else {
        await wishlistApi.add(productId);
        setIsInWishlist(true);
      }
    } catch (error: any) {
      // Handle authentication errors by redirecting to login
      if (error?.message?.includes('token') || error?.message?.includes('Unauthorized')) {
        router.push('/login');
        return;
      }
      console.error('Error toggling wishlist:', error);
      alert(error.message || 'Không thể cập nhật wishlist');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={toggleWishlist}
      disabled={loading}
      size={size}
      variant={variant}
      className={cn(
        'relative transition-all pointer-events-auto',
        isInWishlist && 'text-red-500 hover:text-red-600',
        className
      )}
      aria-label={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Image
        src={isInWishlist ? wishlistActiveIcon : wishlistInactiveIcon}
        alt={isInWishlist ? 'In wishlist' : 'Add to wishlist'}
        width={40}
        height={40}
        className="h-10 w-10 object-contain"
      />
      {showText && (
        <span className="ml-2">
          {isInWishlist ? 'Đã yêu thích' : 'Yêu thích'}
        </span>
      )}
    </Button>
  );
}

