// Example: How to use the new Ant Design components in your routes

import { Routes, Route } from 'react-router-dom';

// Import Ant Design versions
import ProductsListAnt from './pages/products/ProductsListAnt';
import ProductCreateAnt from './pages/products/ProductCreateAnt';
import CouponFormAnt from './pages/coupons/CouponFormAnt';
import CategoriesListAnt from './pages/categories/CategoriesListAnt';

// Keep original shadcn versions as backup
import ProductsList from './pages/products/ProductsList';
import ProductCreate from './pages/products/ProductCreate';
import CouponForm from './pages/coupons/CouponForm';
import CouponsList from './pages/coupons/CouponsList';
import CategoriesList from './pages/categories/CategoriesList';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Products - Using Ant Design */}
      <Route path="/products" element={<ProductsListAnt />} />
      <Route path="/products/new" element={<ProductCreateAnt />} />
      
      {/* Coupons - Using Ant Design */}
      <Route path="/coupons" element={<CouponsList />} />
      <Route path="/coupons/new" element={<CouponFormAnt />} />
      <Route path="/coupons/:id/edit" element={<CouponFormAnt />} />
      
      {/* Categories - Using Ant Design */}
      <Route path="/categories" element={<CategoriesListAnt />} />
      
      {/* Backup routes with original shadcn components */}
      <Route path="/products-shadcn" element={<ProductsList />} />
      <Route path="/products-shadcn/new" element={<ProductCreate />} />
      <Route path="/coupons-shadcn/new" element={<CouponForm />} />
      <Route path="/categories-shadcn" element={<CategoriesList />} />
    </Routes>
  );
}

// Comparison Summary:
// 
// ProductsListAnt vs ProductsList:
// ✅ Better: Sorting, filtering, pagination, image preview, dropdown menus
// ⚠️ Bundle: +50KB but worth it for features
// 
// CouponFormAnt vs CouponForm:
// ✅ Better: DateRangePicker, form validation, number formatting
// ⚠️ Different API: Uses Ant Form instead of manual state
// 
// ProductCreateAnt vs ProductCreate:
// ✅ Better: Drag-drop upload, better validation, cleaner code
// ⚠️ Bundle: +30KB for Upload component
// 
// CategoriesListAnt vs CategoriesList:
// ✅ Better: Tree view, drag-drop ready, better hierarchy display
// ⚠️ Different structure: Uses Ant Tree instead of custom rendering
