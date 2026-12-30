import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { initMetaPixel, trackPageView } from '../utils/metaPixel';
import { AdminLayout } from '../components/admin/AdminLayout';
import { AdminRoute } from '../components/admin/AdminRoute';
import { MainLayout } from '../layouts/MainLayout';
import AboutPage from '../pages/AboutPage';
import AccountPage from '../pages/AccountPage';
import AdminCategoriesPage from '../pages/admin/AdminCategoriesPage';
import AdminCategoryFormPage from '../pages/admin/AdminCategoryFormPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminInventoryPage from '../pages/admin/AdminInventoryPage';
import AdminLoginPage from '../pages/admin/AdminLoginPage';
import AdminOrdersPage from '../pages/admin/AdminOrdersPage';
import AdminProductFormPage from '../pages/admin/AdminProductFormPage';
import AdminProductsPage from '../pages/admin/AdminProductsPage';
import CartPage from '../pages/CartPage';
import CheckoutPage from '../pages/CheckoutPage';
import ContactPage from '../pages/ContactPage';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import {
  PrivacyPolicyPage,
  ReturnsPage,
  TermsPage,
} from '../pages/PolicyPages';
import ProductDetailPage from '../pages/ProductDetailPage';
import RegisterPage from '../pages/RegisterPage';
import ShopPage from '../pages/ShopPage';

const MetaPixelTracker = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    initMetaPixel();
    trackPageView(`${pathname}${search}`);
  }, [pathname, search]);

  return null;
};

export const AppRoutes = () => (
  <BrowserRouter>
    <MetaPixelTracker />
    <Routes>
      <Route path="/admin/login" element={<AdminLoginPage />} />

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="products/new" element={<AdminProductFormPage />} />
          <Route path="products/:id/edit" element={<AdminProductFormPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="categories/new" element={<AdminCategoryFormPage />} />
          <Route path="categories/:id/edit" element={<AdminCategoryFormPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
        </Route>
      </Route>

      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/returns" element={<ReturnsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  </BrowserRouter>
);
