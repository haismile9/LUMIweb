'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ShoppingBag, MapPin, Heart, Star } from 'lucide-react';
import { authApi } from '@/lib/api-client';

interface UserStats {
  orders: number;
  addresses: number;
  wishlist: number;
  reviews: number;
}

export default function AccountPage() {
  const router = useRouter();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const reduxUser = useAppSelector((state) => state.auth.user);
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<UserStats>({ orders: 0, addresses: 0, wishlist: 0, reviews: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      // If we're not authenticated in Redux, redirect to login
      if (!isAuthenticated) {
        router.push('/login');
        return;
      }

      try {
        const data: any = await authApi.getMe();
        setUser(data?.data || data);

        // Fetch stats (in real app, these would come from separate endpoints)
        // For now, using mock data
        setStats({
          orders: 0,
          addresses: 0,
          wishlist: 0,
          reviews: 0,
        });
      } catch (error) {
        console.error('Error fetching user:', error);
        // If fetch fails (e.g. cookie expired), redirect to login
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [isAuthenticated, router]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* User Info Card */}
      <Card>
        <CardHeader>
          <CardTitle>Thông tin tài khoản</CardTitle>
          <CardDescription>Chi tiết tài khoản của bạn</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Họ tên</p>
              <p className="text-lg font-semibold">{user?.name || 'Chưa cập nhật'}</p>
            </div>
            {user?.emailVerified && (
              <Badge variant="outline" className="bg-green-50 text-green-700">
                Email đã xác thực
              </Badge>
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Email</p>
            <p className="text-lg">{user?.email}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Số điện thoại</p>
            <p className="text-lg">{user?.phone || 'Chưa cập nhật'}</p>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Đơn hàng</CardTitle>
            <ShoppingBag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.orders}</div>
            <p className="text-xs text-muted-foreground">Tổng số đơn hàng</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Địa chỉ</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.addresses}</div>
            <p className="text-xs text-muted-foreground">Địa chỉ đã lưu</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Yêu thích</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.wishlist}</div>
            <p className="text-xs text-muted-foreground">Sản phẩm yêu thích</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Đánh giá</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.reviews}</div>
            <p className="text-xs text-muted-foreground">Đánh giá đã viết</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Hoạt động gần đây</CardTitle>
          <CardDescription>Chưa có hoạt động nào</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Bắt đầu mua sắm để xem lịch sử hoạt động của bạn
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

