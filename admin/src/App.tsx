import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';
import { useAppSelector, useAppDispatch } from './store/hooks';
import { logout } from './store/slices/authSlice';
import { isTokenExpired, getTokenRemainingTime } from './lib/jwt';
import { toast } from 'sonner';
import DashboardLayout from './layouts/DashboardLayout';
import LoginAnt from './pages/login/LoginAnt';
import DashboardAnt from './pages/dashboard/DashboardAnt';
import ProductsListAnt from './pages/products/ProductsListAnt';
import ProductCreateAnt from './pages/products/ProductCreateAnt';
import ProductEditAnt from './pages/products/ProductEditAnt';
import CategoriesListAnt from './pages/categories/CategoriesListAnt';
import CategoryCreateAnt from './pages/categories/CategoryCreateAnt';
import CategoryEditAnt from './pages/categories/CategoryEditAnt';
import CollectionsListAnt from './pages/collections/CollectionsListAnt';
import CollectionCreateAnt from './pages/collections/CollectionCreateAnt';
import CollectionEditAnt from './pages/collections/CollectionEditAnt';
import OrdersListAnt from './pages/orders/OrdersListAnt';
import OrderDetailAnt from './pages/orders/OrderDetailAnt';
import UsersListAnt from './pages/users/UsersListAnt';
import UserDetailAnt from './pages/users/UserDetailAnt';
import ReviewsListAnt from './pages/reviews/ReviewsListAnt';
import PagesListAnt from './pages/cms/PagesListAnt';
import PageCreateAnt from './pages/cms/PageCreateAnt';
import PageEditAnt from './pages/cms/PageEditAnt';
import CouponsListAnt from './pages/coupons/CouponsListAnt';
import CouponFormAnt from './pages/coupons/CouponFormAnt';
import ShippingMethodsListAnt from './pages/shipping/ShippingMethodsListAnt';
import ShippingMethodFormAnt from './pages/shipping/ShippingMethodFormAnt';
import SettingsAnt from './pages/setting/SettingsAnt';

// Protected route wrapper
function ProtectedRoute({ children }: { children: ReactNode }) {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const isAuthenticated = !!accessToken;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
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
      <Route path="/login" element={<LoginAnt />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <DashboardAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <ProductsListAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <ProductCreateAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <ProductEditAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/categories"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <CategoriesListAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/categories/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <CategoryCreateAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/categories/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <CategoryEditAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/collections"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <CollectionsListAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/collections/create"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <CollectionCreateAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/collections/edit/:id"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <CollectionEditAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <OrdersListAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders/:id"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <OrderDetailAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <UsersListAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users/:id"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <UserDetailAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/reviews"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <ReviewsListAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/coupons"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <CouponsListAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/coupons/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <CouponFormAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/coupons/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <CouponFormAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/shipping"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <ShippingMethodsListAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/shipping/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <ShippingMethodFormAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/shipping/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <ShippingMethodFormAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/cms"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <PagesListAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/cms/new"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <PageCreateAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/cms/:id/edit"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <PageEditAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <SettingsAnt />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
