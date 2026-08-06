'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { MapPin, Plus, Pencil, Trash2, Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { addressesApi } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';
import { useVnUnits } from '@/hooks/use-vn-units';

interface Address {
  id: string;
  name: string;
  phone: string;
  address1: string;
  address2?: string;
  city: string;
  province: string;
  country: string;
  zip: string;
  isDefault: boolean;
}

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const user = useAuthStore((state) => state.user);
  const { vnUnits, getWards } = useVnUnits();
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address1: '',
    address2: '',
    city: '',
    province: '',
    country: 'Vietnam',
    zip: '',
    isDefault: false,
  });

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      const data = await addressesApi.getAll() as any;
      setAddresses(data.data || []);
    } catch (error) {
      console.error('Error fetching addresses:', error);
    } finally {
      setLoading(false);
    }
  };

  const openDialog = (address?: Address) => {
    if (address) {
      setEditingAddress(address);
      setFormData({
        name: address.name,
        phone: address.phone,
        address1: address.address1,
        address2: address.address2 || '',
        city: address.city,
        province: address.province,
        country: address.country,
        zip: address.zip || '',
        isDefault: address.isDefault || false,
      });
    } else {
      setEditingAddress(null);
      setFormData({
        name: '',
        phone: '',
        address1: '',
        address2: '',
        city: '',
        province: '',
        country: 'Vietnam',
        zip: '',
        isDefault: false,
      });
    }
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      ...formData,
      name: user?.name || 'Khách hàng',
      phone: user?.phone || '',
    };

    try {
      if (editingAddress) {
        await addressesApi.update(editingAddress.id, payload);
      } else {
        await addressesApi.create(payload);
      }
      await fetchAddresses();
      setDialogOpen(false);
    } catch (error: any) {
      alert(error.message || 'Không thể lưu địa chỉ');
    } finally {
      setLoading(false);
    }
  };

  const setDefaultAddress = async (addressId: string) => {
    try {
      await addressesApi.setDefault(addressId);
      await fetchAddresses();
    } catch (error) {
      alert('Không thể đặt địa chỉ mặc định');
    }
  };

  const deleteAddress = async (addressId: string) => {
    if (!confirm('Bạn có chắc muốn xóa địa chỉ này?')) return;

    try {
      await addressesApi.delete(addressId);
      await fetchAddresses();
    } catch (error) {
      alert('Không thể xóa địa chỉ');
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Địa chỉ của tôi</h2>
          <p className="text-muted-foreground">Quản lý địa chỉ giao hàng</p>
        </div>
        <Button onClick={() => openDialog()} className="relative z-10">
          <Plus className="mr-2 h-4 w-4" />
          Thêm địa chỉ mới
        </Button>
      </div>

      {addresses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MapPin className="h-16 w-16 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">Chưa có địa chỉ nào</p>
            <p className="text-sm text-muted-foreground mb-6">
              Thêm địa chỉ để giao hàng nhanh hơn
            </p>
            
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((address) => (
            <Card key={address.id} className="bg-white border-border shadow-sm hover:border-primary/50 hover:shadow-md transition-all duration-200">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">
                    {address.name}
                  </CardTitle>
                  {address.isDefault && (
                    <Badge variant="outline" className="bg-accent text-primary border-none shadow-sm">
                      <Check className="mr-1 h-3 w-3" />
                      Mặc định
                    </Badge>
                  )}
                </div>
                <CardDescription>{address.phone}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-sm">
                  <p>{address.address1}</p>
                  <p>
                    {address.address2 ? `${address.address2}, ` : ''}
                    {address.city ? `${address.city}, ` : ''}
                    {address.province}
                  </p>
                  <p>{address.country}</p>
                </div>
                <div className="flex gap-2">
                  {!address.isDefault && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDefaultAddress(address.id)}
                    >
                      Đặt làm mặc định
                    </Button>
                  )}
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => openDialog(address)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteAddress(address.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {dialogOpen && (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingAddress ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ mới'}
              </DialogTitle>
              <DialogDescription>
                Nhập thông tin địa chỉ giao hàng
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="address1">Địa chỉ cụ thể</Label>
                <Input 
                  id="address1" 
                  placeholder="123 Đường ABC" 
                  value={formData.address1}
                  onChange={(e) => setFormData({ ...formData, address1: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="province">Tỉnh/Thành phố</Label>
                <Select
                  value={formData.province}
                  onValueChange={(val) => setFormData({ ...formData, province: val, address2: '' })}
                >
                  <SelectTrigger id="province">
                    <SelectValue placeholder="Chọn Tỉnh/Thành phố" />
                  </SelectTrigger>
                  <SelectContent>
                    {vnUnits.map((p) => (
                      <SelectItem key={p.Code} value={p.Name}>
                        {p.Name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address2">Phường/Xã</Label>
                <Select
                  value={formData.address2}
                  onValueChange={(val) => setFormData({ ...formData, address2: val })}
                  disabled={!formData.province}
                >
                  <SelectTrigger id="address2">
                    <SelectValue placeholder="Chọn Phường/Xã" />
                  </SelectTrigger>
                  <SelectContent>
                    {getWards(formData.province).map((w: any) => (
                      <SelectItem key={w.Code} value={w.FullName}>
                        {w.FullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2 pt-2">
                <Checkbox
                  id="isDefault"
                  checked={formData.isDefault}
                  onCheckedChange={(checked) => setFormData({ ...formData, isDefault: checked as boolean })}
                  disabled={editingAddress?.isDefault && addresses.length === 1}
                />
                <Label htmlFor="isDefault" className="text-sm font-normal cursor-pointer">
                  Đặt làm địa chỉ mặc định
                </Label>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Đang lưu...' : (editingAddress ? 'Cập nhật' : 'Lưu địa chỉ')}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

