import { ReactNode, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Settings, 
  FileText,
  Folders,
  Star,
  Box,
  Tag,
  Truck
} from 'lucide-react';
import { Breadcrumb, Avatar, Dropdown, Badge, message } from 'antd';
import { 
  BellOutlined, 
  UserOutlined, 
  SettingOutlined, 
  LogoutOutlined,
  KeyOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const accessToken = useAppSelector((state) => state.auth.accessToken);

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

  // Breadcrumb mapping
  const breadcrumbNameMap: Record<string, string> = {
    '/': 'Dashboard',
    '/products': 'Sản phẩm',
    '/products/new': 'Tạo sản phẩm',
    '/categories': 'Danh mục',
    '/categories/new': 'Tạo danh mục',
    '/collections': 'Bộ sưu tập',
    '/collections/create': 'Tạo bộ sưu tập',
    '/orders': 'Đơn hàng',
    '/users': 'Người dùng',
    '/reviews': 'Đánh giá',
    '/coupons': 'Mã giảm giá',
    '/coupons/new': 'Tạo mã giảm giá',
    '/shipping': 'Vận chuyển',
    '/shipping/new': 'Tạo phương thức vận chuyển',
    '/cms': 'Trang CMS',
    '/cms/new': 'Tạo trang mới',
    '/settings': 'Cài đặt',
  };

  const handleLogout = async () => {
    try {
      // Gọi API logout để revoke session trong Redis
      if (accessToken) {
        await fetch('http://127.0.0.1:5002/api/auth/admin/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        });
      }
      dispatch(logout());
      message.success('Đăng xuất thành công!');
    } catch (error) {
      // Vẫn logout local ngay cả khi API fail
      dispatch(logout());
    }
  };

  // Generate breadcrumb items
  const breadcrumbItems = useMemo(() => {
    const pathSnippets = location.pathname.split('/').filter((i) => i);
    
    const items = [
      {
        title: (
          <Link to="/">
            <HomeOutlined style={{ marginRight: 4 }} />
            Dashboard
          </Link>
        ),
      },
    ];

    // Filter out ID segments (UUIDs/CUIDs) and process remaining
    const filteredSnippets = pathSnippets.filter((snippet) => {
      // Skip if it looks like an ID (CUID or UUID pattern)
      return !(/^[a-z0-9]{25}$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(snippet));
    });

    // Helper function to get breadcrumb title
    const getBreadcrumbTitle = (snippet: string, fullUrl: string): string => {
      // Check if it's in the static map first
      if (breadcrumbNameMap[fullUrl]) {
        return breadcrumbNameMap[fullUrl];
      }
      
      // Handle action keywords
      const actionMap: Record<string, string> = {
        'edit': 'Chỉnh sửa',
        'new': 'Tạo mới',
        'create': 'Tạo mới',
      };
      
      if (actionMap[snippet]) {
        return actionMap[snippet];
      }
      
      return snippet;
    };

    filteredSnippets.forEach((snippet, index) => {
      const url = `/${filteredSnippets.slice(0, index + 1).join('/')}`;
      const isLast = index === filteredSnippets.length - 1;
      const title = getBreadcrumbTitle(snippet, url);

      if (isLast) {
        items.push({ title: <span>{title}</span> });
      } else {
        items.push({
          title: <Link to={url}>{title}</Link>,
        });
      }
    });

    return items;
  }, [location.pathname, breadcrumbNameMap]);

  // User dropdown menu
  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Thông tin cá nhân',
      onClick: () => {
        message.info('Tính năng đang phát triển');
      },
    },
    {
      key: 'change-password',
      icon: <KeyOutlined />,
      label: 'Đổi mật khẩu',
      onClick: () => {
        message.info('Tính năng đang phát triển');
      },
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: 'Cài đặt',
      onClick: () => navigate('/settings'),
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Đăng xuất',
      danger: true,
      onClick: handleLogout,
    },
  ];

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-64 bg-[#1800ad] text-white z-50">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center h-16 px-6 border-b border-[#1400] border-opacity-30">
            <img src="/LUMI.svg" alt="LUMI" className="h-full w-full" />
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href || 
                               (item.href !== '/' && location.pathname.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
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
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 ml-64 flex flex-col h-screen">
        {/* Header Bar */}
        <header className="bg-white border-b border-gray-200 px-8 py-4 sticky top-0 z-40">
          <div className="flex items-center justify-between max-w-[1600px] mx-auto">
            {/* Breadcrumb */}
            <Breadcrumb items={breadcrumbItems} />

            {/* Right side: Notifications & User */}
            <div className="flex items-center gap-4">
              {/* Notifications */}
              <Badge count={0} showZero={false}>
                <BellOutlined 
                  style={{ fontSize: 20, cursor: 'pointer', color: '#666' }}
                  onClick={() => message.info('Không có thông báo mới')}
                />
              </Badge>

              {/* User Dropdown */}
              <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
                <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Avatar 
                    style={{ backgroundColor: '#1800ad' }} 
                    icon={<UserOutlined />}
                  >
                    {user?.name?.charAt(0).toUpperCase()}
                  </Avatar>
                  <div style={{ lineHeight: 1.2 }}>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{user?.name}</div>
                    <div style={{ fontSize: 12, color: '#999' }}>{user?.role}</div>
                  </div>
                </div>
              </Dropdown>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-gray-100">
          <div className="p-8">
            <div className="max-w-[1600px] mx-auto">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
