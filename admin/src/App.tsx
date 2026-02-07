import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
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
import ReviewsListAnt from './pages/reviews/ReviewsListAnt';
import PagesListAnt from './pages/cms/PagesListAnt';
import PageCreateAnt from './pages/cms/PageCreateAnt';
import PageEditAnt from './pages/cms/PageEditAnt';
import CouponsListAnt from './pages/coupons/CouponsListAnt';
import CouponFormAnt from './pages/coupons/CouponFormAnt';
import ShippingMethodsListAnt from './pages/shipping/ShippingMethodsListAnt';
import ShippingMethodFormAnt from './pages/shipping/ShippingMethodFormAnt';
import SettingsAnt from './pages/setting/SettingsAnt';

function App() {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const isAuthenticated = !!accessToken;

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

  if (!isAuthenticated) {
    return <LoginAnt />;
  }

  return (
    <DashboardLayout>
      <Routes>
        <Route path="/" element={<DashboardAnt />} />
        <Route path="/products" element={<ProductsListAnt />} />
        <Route path="/products/new" element={<ProductCreateAnt />} />
        <Route path="/products/:id/edit" element={<ProductEditAnt />} />
        <Route path="/categories" element={<CategoriesListAnt />} />
        <Route path="/categories/new" element={<CategoryCreateAnt />} />
        <Route path="/categories/:id/edit" element={<CategoryEditAnt />} />
        <Route path="/collections" element={<CollectionsListAnt />} />
        <Route path="/collections/create" element={<CollectionCreateAnt />} />
        <Route path="/collections/edit/:id" element={<CollectionEditAnt />} />
        <Route path="/orders" element={<OrdersListAnt />} />
        <Route path="/orders/:id" element={<OrderDetailAnt />} />
        <Route path="/users" element={<UsersListAnt />} />
        <Route path="/reviews" element={<ReviewsListAnt />} />
        <Route path="/coupons" element={<CouponsListAnt />} />
        <Route path="/coupons/new" element={<CouponFormAnt />} />
        <Route path="/coupons/:id/edit" element={<CouponFormAnt />} />
        <Route path="/shipping" element={<ShippingMethodsListAnt />} />
        <Route path="/shipping/new" element={<ShippingMethodFormAnt />} />
        <Route path="/shipping/:id/edit" element={<ShippingMethodFormAnt />} />
        <Route path="/cms" element={<PagesListAnt />} />
        <Route path="/cms/new" element={<PageCreateAnt />} />
        <Route path="/cms/:id/edit" element={<PageEditAnt />} />
        <Route path="/settings" element={<SettingsAnt />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

export default App;
