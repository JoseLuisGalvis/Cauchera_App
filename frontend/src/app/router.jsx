import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout } from './Layout.jsx';
import { Home } from '../pages/Home.jsx';
import { Products } from '../pages/Products.jsx';
import { ProductDetail } from '../pages/ProductDetail.jsx';
import { Cart } from '../pages/Cart.jsx';
import { Checkout } from '../pages/Checkout.jsx';
import { OrderStatus } from '../pages/OrderStatus.jsx';
import { LegalPage } from '../pages/LegalPage.jsx';
import { Withdrawal } from '../pages/Withdrawal.jsx';
import { NotFound } from '../pages/NotFound.jsx';

const AdminLogin = lazy(() => import('../pages/admin/AdminLogin.jsx'));
const AdminLayout = lazy(() => import('../pages/admin/AdminLayout.jsx'));
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard.jsx'));
const AdminOrders = lazy(() => import('../pages/admin/AdminOrders.jsx'));
const AdminWithdrawals = lazy(() => import('../pages/admin/AdminWithdrawals.jsx'));
const AdminProducts = lazy(() => import('../pages/admin/AdminProducts.jsx'));
const AdminInventory = lazy(() => import('../pages/admin/AdminInventory.jsx'));
const AdminSettings = lazy(() => import('../pages/admin/AdminSettings.jsx'));

function LazyFallback() {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center">
      <div className="spinner-border text-primary" role="status" />
    </div>
  );
}

export function AppRouter() {
  return (
    <Suspense fallback={<LazyFallback />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/productos" element={<Products />} />
          <Route path="/cauchos/:slug" element={<ProductDetail />} />
          <Route path="/carrito" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pedido/:code" element={<OrderStatus />} />
          <Route path="/terminos" element={<LegalPage type="terms" />} />
          <Route path="/privacidad" element={<LegalPage type="privacy" />} />
          <Route path="/cookies" element={<LegalPage type="cookies" />} />
          <Route path="/arrepentimiento" element={<Withdrawal />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="withdrawals" element={<AdminWithdrawals />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
