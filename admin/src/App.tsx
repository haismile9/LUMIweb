import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useEffect, type ReactNode, lazy, Suspense, useState } from 'react';
import { useAppSelector, useAppDispatch } from './store/hooks';
import { logout, setCredentials } from './store/slices/authSlice';
import { toast } from 'sonner';
import { Spin } from 'antd';
import { authAPI } from './lib/api';
import DashboardLayout from './layouts/DashboardLayout';

const LoginAnt = lazy(() => import('./pages/login/LoginAnt'));
const DashboardAnt = lazy(() => import('./pages/dashboard/DashboardAnt'));
const ProductsListAnt = lazy(() => import('./pages/products/ProductsList'));
const ProductCreateAnt = lazy(() => import('./pages/products/ProductCreate'));
const ProductEditAnt = lazy(() => import('./pages/products/ProductEdit'));
const CategoriesListAnt = lazy(() => import('./pages/categories/CategoriesListAnt'));
const CategoryCreateAnt = lazy(() => import('./pages/categories/CategoryCreateAnt'));
const CategoryEditAnt = lazy(() => import('./pages/categories/CategoryEditAnt'));
const CollectionsListAnt = lazy(() => import('./pages/collections/CollectionsListAnt'));
const CollectionCreateAnt = lazy(() => import('./pages/collections/CollectionCreateAnt'));
const CollectionEditAnt = lazy(() => import('./pages/collections/CollectionEditAnt'));
const OrdersListAnt = lazy(() => import('./pages/orders/OrdersListAnt'));
const OrderDetailAnt = lazy(() => import('./pages/orders/OrderDetailAnt'));
const UsersListAnt = lazy(() => import('./pages/users/UsersListAnt'));
const UserDetailAnt = lazy(() => import('./pages/users/UserDetailAnt'));
const ReviewsListAnt = lazy(() => import('./pages/reviews/ReviewsListAnt'));
const PagesListAnt = lazy(() => import('./pages/cms/PagesListAnt'));
const PageCreateAnt = lazy(() => import('./pages/cms/PageCreateAnt'));
const PageEditAnt = lazy(() => import('./pages/cms/PageEditAnt'));
const CouponsListAnt = lazy(() => import('./pages/coupons/CouponsListAnt'));
const CouponFormAnt = lazy(() => import('./pages/coupons/CouponFormAnt'));
const ShippingMethodsListAnt = lazy(() => import('./pages/shipping/ShippingMethodsList'));
const ShippingMethodFormAnt = lazy(() => import('./pages/shipping/ShippingMethodForm'));
const SettingsAnt = lazy(() => import('./pages/setting/SettingsAnt'));

// Protected route wrapper with session restoration
function ProtectedRoute({ children }: { children?: ReactNode }) {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      if (user) {
        setIsChecking(false);
        return;
      }

      try {
        const userData = await authAPI.getMe();
        if (userData) {
          dispatch(setCredentials({ user: userData }));
        }
      } catch (error) {
        console.error('Failed to restore session:', error);
      } finally {
        setIsChecking(false);
      }
    };

    checkAuth();
  }, [user, dispatch]);

  if (isChecking) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-gray-50">
        <Spin size="large" tip="Đang kiểm tra phiên đăng nhập..." />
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
    <Suspense fallback={<div className="p-6">Đang tải trang...</div>}>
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
            <LoginAnt />
          </RouteLoader>
        }
      />

      {/* Protected Routes Wrapper */}
      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<RouteLoader><DashboardAnt /></RouteLoader>} />

        {/* Products */}
        <Route path="products" element={<RouteLoader><ProductsListAnt /></RouteLoader>} />
        <Route path="products/new" element={<RouteLoader><ProductCreateAnt /></RouteLoader>} />
        <Route path="products/:id/edit" element={<RouteLoader><ProductEditAnt /></RouteLoader>} />

        {/* Categories */}
        <Route path="categories" element={<RouteLoader><CategoriesListAnt /></RouteLoader>} />
        <Route path="categories/new" element={<RouteLoader><CategoryCreateAnt /></RouteLoader>} />
        <Route path="categories/:id/edit" element={<RouteLoader><CategoryEditAnt /></RouteLoader>} />

        {/* Collections */}
        <Route path="collections" element={<RouteLoader><CollectionsListAnt /></RouteLoader>} />
        <Route path="collections/new" element={<RouteLoader><CollectionCreateAnt /></RouteLoader>} />
        <Route path="collections/:id/edit" element={<RouteLoader><CollectionEditAnt /></RouteLoader>} />

        {/* Orders */}
        <Route path="orders" element={<RouteLoader><OrdersListAnt /></RouteLoader>} />
        <Route path="orders/:id" element={<RouteLoader><OrderDetailAnt /></RouteLoader>} />

        {/* Users */}
        <Route path="users" element={<RouteLoader><UsersListAnt /></RouteLoader>} />
        <Route path="users/:id" element={<RouteLoader><UserDetailAnt /></RouteLoader>} />

        {/* Other Modules */}
        <Route path="reviews" element={<RouteLoader><ReviewsListAnt /></RouteLoader>} />
        <Route path="coupons" element={<RouteLoader><CouponsListAnt /></RouteLoader>} />
        <Route path="coupons/new" element={<RouteLoader><CouponFormAnt /></RouteLoader>} />
        <Route path="coupons/:id/edit" element={<RouteLoader><CouponFormAnt /></RouteLoader>} />

        <Route path="shipping" element={<RouteLoader><ShippingMethodsListAnt /></RouteLoader>} />
        <Route path="shipping/new" element={<RouteLoader><ShippingMethodFormAnt /></RouteLoader>} />
        <Route path="shipping/:id/edit" element={<RouteLoader><ShippingMethodFormAnt /></RouteLoader>} />

        <Route path="cms" element={<RouteLoader><PagesListAnt /></RouteLoader>} />
        <Route path="cms/new" element={<RouteLoader><PageCreateAnt /></RouteLoader>} />
        <Route path="cms/:id/edit" element={<RouteLoader><PageEditAnt /></RouteLoader>} />

        <Route path="settings" element={<RouteLoader><SettingsAnt /></RouteLoader>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
