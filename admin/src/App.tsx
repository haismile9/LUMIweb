import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, type ReactNode, lazy, Suspense } from 'react';
import { useAppSelector, useAppDispatch } from './store/hooks';
import { logout } from './store/slices/authSlice';
import { isTokenExpired, getTokenRemainingTime } from './lib/jwt';
import { toast } from 'sonner';
import DashboardLayout from './layouts/DashboardLayout';

const LoginAnt = lazy(() => import('./pages/login/LoginAnt'));
const DashboardAnt = lazy(() => import('./pages/dashboard/DashboardAnt'));
const ProductsListAnt = lazy(() => import('./pages/products/ProductsListAnt'));
const ProductCreateAnt = lazy(() => import('./pages/products/ProductCreateAnt'));
const ProductEditAnt = lazy(() => import('./pages/products/ProductEditAnt'));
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
const ShippingMethodsListAnt = lazy(() => import('./pages/shipping/ShippingMethodsListAnt'));
const ShippingMethodFormAnt = lazy(() => import('./pages/shipping/ShippingMethodFormAnt'));
const SettingsAnt = lazy(() => import('./pages/setting/SettingsAnt'));

// Protected route wrapper
function ProtectedRoute({ children }: { children: ReactNode }) {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const isAuthenticated = !!accessToken;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function RouteLoader({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="p-6">Đang tải trang...</div>}>
      {children}
    </Suspense>
  );
}

function App() {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((state) => state.auth.accessToken);

  // Auto logout when token expires
  useEffect(() => {
    if (!accessToken || typeof accessToken !== 'string') return;

    // Check if token is already expired
    if (isTokenExpired(accessToken)) {
      toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      dispatch(logout());
      return;
    }

    // Calculate remaining time and set auto-logout timer
    const remainingTime = getTokenRemainingTime(accessToken);
    
    // If remaining time is invalid or too short, logout immediately
    if (remainingTime <= 0) {
      dispatch(logout());
      return;
    }
    
    // Show warning 5 minutes before expiry
    const warningTime = remainingTime - 5 * 60 * 1000; // 5 minutes before
    let warningTimer: number | null = null;
    
    if (warningTime > 0) {
      warningTimer = setTimeout(() => {
        toast.warning('Phiên đăng nhập sắp hết hạn. Vui lòng lưu công việc của bạn.');
      }, warningTime);
    }

    // Auto logout when token expires
    const logoutTimer = setTimeout(() => {
      toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      dispatch(logout());
    }, remainingTime);

    // Cleanup timers
    return () => {
      if (warningTimer) clearTimeout(warningTimer);
      clearTimeout(logoutTimer);
    };
  }, [accessToken, dispatch]);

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
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <DashboardAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <ProductsListAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <ProductCreateAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <ProductEditAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/categories"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <CategoriesListAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/categories/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <CategoryCreateAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/categories/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <CategoryEditAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/collections"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <CollectionsListAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/collections/create"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <CollectionCreateAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/collections/edit/:id"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <CollectionEditAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <OrdersListAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders/:id"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <OrderDetailAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <UsersListAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users/:id"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <UserDetailAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/reviews"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <ReviewsListAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/coupons"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <CouponsListAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/coupons/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <CouponFormAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/coupons/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <CouponFormAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/shipping"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <ShippingMethodsListAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/shipping/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <ShippingMethodFormAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/shipping/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <ShippingMethodFormAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/cms"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <PagesListAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/cms/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <PageCreateAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/cms/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <PageEditAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RouteLoader>
                <SettingsAnt />
              </RouteLoader>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
