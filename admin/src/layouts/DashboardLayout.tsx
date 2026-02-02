import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import { toast } from 'sonner';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Settings, 
  LogOut,
  FileText,
  Folders,
  Star,
  Box,
  Tag,
  Truck
} from 'lucide-react';

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const token = useAppSelector((state) => state.auth.token);

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Sản phẩm', href: '/products', icon: Package },
    { name: 'Danh mục', href: '/categories', icon: Folders },
    { name: 'Bộ sưu tập', href: '/collections', icon: Box },
    { name: 'Đơn hàng', href: '/orders', icon: ShoppingCart },
    { name: 'Mã giảm giá', href: '/coupons', icon: Tag },
    { name: 'Vận chuyển', href: '/shipping', icon: Truck },
    { name: 'Người dùng', href: '/users', icon: Users },
    { name: 'Đánh giá', href: '/reviews', icon: Star },
    { name: 'Trang CMS', href: '/cms', icon: FileText },
    { name: 'Cài đặt', href: '/settings', icon: Settings },
  ];

  const handleLogout = async () => {
    try {
      // Gọi API logout để revoke session trong Redis
      if (token) {
        await fetch('http://127.0.0.1:5002/api/auth/admin/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      }
      dispatch(logout());
      toast.success('Đăng xuất thành công!');
    } catch (error) {
      // Vẫn logout local ngay cả khi API fail
      dispatch(logout());
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-64 bg-[#1800ad] text-white">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center h-16 px-6 border-b border-[#1400] border-opacity-30">
            <img src="/LUMI.svg" alt="LUMI" className="h-full w-full" />
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href || 
                               (item.href !== '/' && location.pathname.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-[#ffde59] text-[#1800ad] font-semibold'
                      : 'text-gray-200 hover:bg-[#2400d4] hover:text-white'
                  }`}
                >
                  <div className="flex items-center">
          <item.icon className="w-5 h-5 mr-3" />
          {item.name}
        </div>
        {isActive && (
          <img src="/LUMI.svg" alt="" className="w-5 h-5 opacity-80" />
        )}
      </Link>
    );
  })}
</nav>

          {/* User Info */}
          <div className="p-4 border-t border-[#1400] border-opacity-30">
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 rounded-full bg-[#ffde59] flex items-center justify-center">
                <span className="text-lg font-semibold text-[#1800ad]">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium">{user?.name}</p>
                <p className="text-xs text-gray-400">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-4 py-2 text-sm text-gray-200 hover:bg-[#2400d4] hover:text-white rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="ml-64">
        <main className="p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
