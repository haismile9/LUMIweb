'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronRight, Lock, Mail } from 'lucide-react';
import { authApi } from '@/lib/api-client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AccountPage() {
  const router = useRouter();
  const updateProfile = useAuthStore((state) => state.updateProfile);
  
  const [user, setUser] = useState<any>(null);
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog states
  const [isNameOpen, setIsNameOpen] = useState(false);
  const [isPhoneOpen, setIsPhoneOpen] = useState(false);
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const data: any = await authApi.getMe();
        const userData = data?.data || data;
        setUser(userData);
        setName(userData?.name || '');
        setPhone(userData?.phone || '');
      } catch (error) {
        console.error('Error fetching user:', error);
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [router]);

  const handleUpdateProfile = async (e: React.FormEvent, type: 'name' | 'phone') => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setActionLoading(true);

    try {
      const payload = type === 'name' 
        ? { name, phone: user?.phone || '' } 
        : { name: user?.name || '', phone };
      await updateProfile(payload);
      setSuccess('Cập nhật thông tin thành công');
      setIsNameOpen(false);
      setIsPhoneOpen(false);
      
      // Update local user state to reflect changes instantly
      setUser((prev: any) => ({ ...prev, ...payload }));
    } catch (err: any) {
      setError(err.message || 'Không thể cập nhật thông tin');
    } finally {
      setActionLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu mới không khớp');
      return;
    }

    if (newPassword.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    setActionLoading(true);

    try {
      await authApi.changePassword(currentPassword, newPassword, confirmPassword);
      setSuccess('Đổi mật khẩu thành công');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsPasswordOpen(false);
    } catch (err: any) {
      setError(err.message || 'Không thể đổi mật khẩu');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-[300px] w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-bold">Thông tin cá nhân</h2>
        {!user?.emailVerified && (
          <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 shadow-sm font-medium">
            Email chưa xác thực
          </Badge>
        )}
      </div>

      {success && (
        <Alert className="bg-green-50 text-green-700 border-green-200">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card className="rounded-xl border bg-white overflow-hidden shadow-sm">
        <div className="flex flex-col">
          {/* Row: Họ và tên */}
          <button 
            type="button"
            onClick={() => {
              setName(user?.name || '');
              setIsNameOpen(true);
            }}
            className="flex items-center justify-between w-full px-6 py-4 border-b hover:bg-gray-50 transition-colors text-left cursor-pointer"
          >
            <span className="font-medium">Họ và tên</span>
            <div className="flex items-center gap-2 text-muted-foreground">
              <span>{user?.name || 'Thêm thông tin'}</span>
              <ChevronRight className="h-4 w-4 opacity-50" />
            </div>
          </button>

          {/* Row: Số điện thoại */}
          <button 
            type="button"
            onClick={() => {
              setPhone(user?.phone || '');
              setIsPhoneOpen(true);
            }}
            className="flex items-center justify-between w-full px-6 py-4 border-b hover:bg-gray-50 transition-colors text-left cursor-pointer"
          >
            <span className="font-medium">Số điện thoại</span>
            <div className="flex items-center gap-2 text-muted-foreground">
              <span>{user?.phone || 'Thêm thông tin'}</span>
              <ChevronRight className="h-4 w-4 opacity-50" />
            </div>
          </button>

          {/* Row: Mật khẩu */}
          <button 
            type="button"
            onClick={() => {
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
              setIsPasswordOpen(true);
            }}
            className="flex items-center justify-between w-full px-6 py-4 border-b hover:bg-gray-50 transition-colors text-left cursor-pointer"
          >
            <span className="font-medium">Đổi mật khẩu</span>
            <div className="flex items-center gap-2 text-muted-foreground">
              <span>********</span>
              <ChevronRight className="h-4 w-4 opacity-50" />
            </div>
          </button>

          {/* Row: Email (Not editable) */}
          <div className="flex items-center justify-between px-6 py-4 text-left">
            <span className="font-medium">Email</span>
            <div className="flex items-center gap-2 text-muted-foreground">
              <span>{user?.email}</span>
              <Lock className="h-4 w-4 opacity-50" />
            </div>
          </div>
        </div>
      </Card>

      {/* DIALOGS */}
      
      {/* Name Dialog */}
      <Dialog open={isNameOpen} onOpenChange={setIsNameOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Họ và tên</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => handleUpdateProfile(e, 'name')} className="space-y-6 mt-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="sr-only">Họ và tên</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập họ và tên"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsNameOpen(false)} className="w-1/2">
                Hủy
              </Button>
              <Button type="submit" disabled={actionLoading} className="w-1/2 bg-black hover:bg-gray-800 text-white">
                {actionLoading ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Phone Dialog */}
      <Dialog open={isPhoneOpen} onOpenChange={setIsPhoneOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Số điện thoại</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => handleUpdateProfile(e, 'phone')} className="space-y-6 mt-4">
            <div className="space-y-2">
              <Label htmlFor="phone" className="sr-only">Số điện thoại</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Nhập số điện thoại"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsPhoneOpen(false)} className="w-1/2">
                Hủy
              </Button>
              <Button type="submit" disabled={actionLoading} className="w-1/2 bg-black hover:bg-gray-800 text-white">
                {actionLoading ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Password Dialog */}
      <Dialog open={isPasswordOpen} onOpenChange={setIsPasswordOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Đổi mật khẩu</DialogTitle>
            <DialogDescription>
              Vui lòng nhập mật khẩu hiện tại và mật khẩu mới để thay đổi.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangePassword} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Mật khẩu hiện tại</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">Mật khẩu mới</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Xác nhận mật khẩu mới</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <Button type="button" variant="outline" onClick={() => setIsPasswordOpen(false)} className="w-1/2">
                Hủy
              </Button>
              <Button type="submit" disabled={actionLoading} className="w-1/2 bg-black hover:bg-gray-800 text-white">
                {actionLoading ? 'Đang xử lý...' : 'Đổi mật khẩu'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
