import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useEffect, type ReactNode, lazy, Suspense, useState } from 'react';
import { useAuthStore } from './store/useAuthStore';
import { Spin } from 'antd';
import { authAPI } from '@/features/auth/services/authApi';
import DashboardLayout from './layouts/DashboardLayout';

const Login = lazy(() => import('./features/auth/pages/Login'));
const Dashboard = lazy(() => import('./features/dashboard/pages/Dashboard'));
const ProductsList = lazy(() => import('./features/products/pages/ProductsList'));
const ProductCreate = lazy(() => import('./features/products/pages/ProductCreate'));
const ProductEdit = lazy(() => import('./features/products/pages/ProductEdit'));
const CategoriesList = lazy(() => import('./features/categories/pages/CategoriesList'));
const CategoryCreate = lazy(() => import('./features/categories/pages/CategoryCreate'));
const CategoryEdit = lazy(() => import('./features/categories/pages/CategoryEdit'));
const CollectionsList = lazy(() => import('./features/collections/pages/CollectionsList'));
const CollectionCreate = lazy(() => import('./features/collections/pages/CollectionCreate'));
const CollectionEdit = lazy(() => import('./features/collections/pages/CollectionEdit'));
const OrdersList = lazy(() => import('./features/orders/pages/OrdersList'));
const OrderDetail = lazy(() => import('./features/orders/pages/OrderDetail'));
const UsersList = lazy(() => import('./features/users/pages/UsersList'));
const UserDetail = lazy(() => import('./features/users/pages/UserDetail'));
const ReviewsList = lazy(() => import('./features/reviews/pages/ReviewsList'));
const PagesList = lazy(() => import('./features/cms/pages/PagesList'));
const PageCreate = lazy(() => import('./features/cms/pages/PageCreate'));
const PageEdit = lazy(() => import('./features/cms/pages/PageEdit'));
const CouponsList = lazy(() => import('./features/coupons/pages/CouponsList'));
const CouponForm = lazy(() => import('./features/coupons/pages/CouponForm'));
const ShippingMethodsList = lazy(() => import('./features/shipping/pages/ShippingMethodsList'));
const ShippingMethodForm = lazy(() => import('./features/shipping/pages/ShippingMethodForm'));
const Settings = lazy(() => import('./features/settings/pages/SettingsList'));

// Protected route wrapper with session restoration
function ProtectedRoute({ children }: { children?: ReactNode }) {
  const { user, setCredentials } = useAuthStore();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { accessToken } = useAuthStore.getState();
        if (!accessToken) {
          const { refreshAccessToken } = await import('./lib/axios');
          const refreshed = await refreshAccessToken();
          if (!refreshed) {
            useAuthStore.getState().logout();
            setIsChecking(false);
            return;
          }
        }

        const userData = await authAPI.getMe();
        if (userData) {
          const resolvedUser = (userData as any).data || userData;
          setCredentials({ user: resolvedUser });
        }
      } catch (error) {
        console.error('Failed to restore session:', error);
        if (error instanceof Error && error.message !== 'Network request failed') {
          useAuthStore.getState().logout();
        }
      } finally {
        setIsChecking(false);
      }
    };

    checkAuth();
  }, [setCredentials]);

  if (isChecking) {
    return (
      <div className="h-screen w-full flex flex-col gap-4 items-center justify-center bg-gray-50">
        <Spin size="large" />
        <span className="text-gray-500 font-medium">Đang kiểm tra phiên đăng nhập...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

function RouteLoader({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
          <Spin size="large" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <RouteLoader>
            <Login />
          </RouteLoader>
        }
      />

      {/* Protected Routes Wrapper */}
      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<RouteLoader><Dashboard /></RouteLoader>} />

        {/* Products */}
        <Route path="products" element={<RouteLoader><ProductsList /></RouteLoader>} />
        <Route path="products/new" element={<RouteLoader><ProductCreate /></RouteLoader>} />
        <Route path="products/:id/edit" element={<RouteLoader><ProductEdit /></RouteLoader>} />

        {/* Categories */}
        <Route path="categories" element={<RouteLoader><CategoriesList /></RouteLoader>} />
        <Route path="categories/new" element={<RouteLoader><CategoryCreate /></RouteLoader>} />
        <Route path="categories/:id/edit" element={<RouteLoader><CategoryEdit /></RouteLoader>} />
        {/* Collections */}
        <Route path="collections" element={<RouteLoader><CollectionsList /></RouteLoader>} />
        <Route path="collections/new" element={<RouteLoader><CollectionCreate /></RouteLoader>} />
        <Route path="collections/:id/edit" element={<RouteLoader><CollectionEdit /></RouteLoader>} />

        {/* Orders */}
        <Route path="orders" element={<RouteLoader><OrdersList /></RouteLoader>} />
        <Route path="orders/:id" element={<RouteLoader><OrderDetail /></RouteLoader>} />

        {/* Users */}
        <Route path="users" element={<RouteLoader><UsersList /></RouteLoader>} />
        <Route path="users/:id" element={<RouteLoader><UserDetail /></RouteLoader>} />

        {/* Other Modules */}
        <Route path="reviews" element={<RouteLoader><ReviewsList /></RouteLoader>} />
        <Route path="coupons" element={<RouteLoader><CouponsList /></RouteLoader>} />
        <Route path="coupons/new" element={<RouteLoader><CouponForm /></RouteLoader>} />
        <Route path="coupons/:id/edit" element={<RouteLoader><CouponForm /></RouteLoader>} />

        <Route path="shipping" element={<RouteLoader><ShippingMethodsList /></RouteLoader>} />
        <Route path="shipping/new" element={<RouteLoader><ShippingMethodForm /></RouteLoader>} />
        <Route path="shipping/:id/edit" element={<RouteLoader><ShippingMethodForm /></RouteLoader>} />

        <Route path="cms" element={<RouteLoader><PagesList /></RouteLoader>} />
        <Route path="cms/new" element={<RouteLoader><PageCreate /></RouteLoader>} />
        <Route path="cms/:id/edit" element={<RouteLoader><PageEdit /></RouteLoader>} />

        <Route path="settings" element={<RouteLoader><Settings /></RouteLoader>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
