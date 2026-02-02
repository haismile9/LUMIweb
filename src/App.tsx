import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppSelector } from './store/hooks';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProductsList from './pages/products/ProductsList';
import ProductCreate from './pages/products/ProductCreate';
import ProductEdit from './pages/products/ProductEdit';
import CategoriesList from './pages/categories/CategoriesList';
import CategoryCreate from './pages/categories/CategoryCreate';
import CategoryEdit from './pages/categories/CategoryEdit';
import CollectionsList from './pages/collections/CollectionsList';
import CollectionCreate from './pages/collections/CollectionCreate';
import CollectionEdit from './pages/collections/CollectionEdit';
import OrdersList from './pages/orders/OrdersList';
import OrderDetail from './pages/orders/OrderDetail';
import UsersList from './pages/users/UsersList';
import ReviewsList from './pages/reviews/ReviewsList';
import PagesList from './pages/cms/PagesList';
import PageCreate from './pages/cms/PageCreate';
import PageEdit from './pages/cms/PageEdit';
import CouponsList from './pages/coupons/CouponsList';
import CouponForm from './pages/coupons/CouponForm';
import ShippingMethodsList from './pages/shipping/ShippingMethodsList';
import ShippingMethodForm from './pages/shipping/ShippingMethodForm';
import Settings from './pages/Settings';

function App() {
  const isAuthenticated = useAppSelector((state) => !!state.auth.token);

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <DashboardLayout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/products" element={<ProductsList />} />
        <Route path="/products/new" element={<ProductCreate />} />
        <Route path="/products/:id/edit" element={<ProductEdit />} />
        <Route path="/categories" element={<CategoriesList />} />
        <Route path="/categories/new" element={<CategoryCreate />} />
        <Route path="/categories/:id/edit" element={<CategoryEdit />} />
        <Route path="/collections" element={<CollectionsList />} />
        <Route path="/collections/create" element={<CollectionCreate />} />
        <Route path="/collections/edit/:id" element={<CollectionEdit />} />
        <Route path="/orders" element={<OrdersList />} />
        <Route path="/orders/:id" element={<OrderDetail />} />
        <Route path="/users" element={<UsersList />} />
        <Route path="/reviews" element={<ReviewsList />} />
        <Route path="/coupons" element={<CouponsList />} />
        <Route path="/coupons/new" element={<CouponForm />} />
        <Route path="/coupons/:id/edit" element={<CouponForm />} />
        <Route path="/shipping" element={<ShippingMethodsList />} />
        <Route path="/shipping/new" element={<ShippingMethodForm />} />
        <Route path="/shipping/:id/edit" element={<ShippingMethodForm />} />
        <Route path="/cms" element={<PagesList />} />
        <Route path="/cms/new" element={<PageCreate />} />
        <Route path="/cms/:id/edit" element={<PageEdit />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

export default App;
