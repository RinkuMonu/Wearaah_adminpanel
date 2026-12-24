
import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { AdminLayout } from '@/layouts/AdminLayout'
import { AuthLayout } from '@/layouts/AuthLayout'

import { BannerFormPage } from '@/pages/banners/BannerFormPage'
import { BannersPage } from '@/pages/banners/BannersPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { CouponsPage } from '@/pages/coupons/CouponsPage'
import { CombosPage } from '@/pages/combos/CombosPage'
import { AnnouncementBarPage } from '@/pages/announcements/AnnouncementBarPage'
import { FestivalOfferPage } from '@/pages/offers/FestivalOfferPage'
import { ContactUsLeadsPage } from '@/pages/contact-leads/ContactUsLeadsPage'
import { FranchiseEnquiriesPage } from '@/pages/franchise/FranchiseEnquiriesPage'
import { CustomerDetailPage } from '@/pages/customers/CustomerDetailPage'
import { CustomersListPage } from '@/pages/customers/CustomersListPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { InventoryPage } from '@/pages/inventory/InventoryPage'
import { OrderDetailPage } from '@/pages/orders/OrderDetailPage'
import { OrdersListPage } from '@/pages/orders/OrdersListPage'
import { PaymentsPage } from '@/pages/payments/PaymentsPage'
import { CategoriesPage } from '@/pages/products/CategoriesPage'
import { CollectionsPage } from '@/pages/products/CollectionsPage'
import { SubCategoriesPage } from '@/pages/products/SubCategoriesPage'
import { ProductDetailPage } from '@/pages/products/ProductDetailPage'
import { ProductFormPage } from '@/pages/products/ProductFormPage'
import { ProductVideosPage } from '@/pages/products/ProductVideosPage'
import { ProductVideoUploadPage } from '@/pages/products/ProductVideoUploadPage'
import { RackProductsPage } from '@/pages/products/RackProductsPage'
import { RackProductFormPage } from '@/pages/products/RackProductFormPage'
import { ProductsListPage } from '@/pages/products/ProductsListPage'
import { ReportsPage } from '@/pages/reports/ReportsPage'
import { ReviewsPage } from '@/pages/reviews/ReviewsPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { StaffPage } from '@/pages/staff/StaffPage'

import { useAuthStore } from '@/store/useAuthStore'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />
  }

  return <>{children}</>
}

export function AppRouter() {
  return (
    <Routes>
      {/* Authentication Routes */}
      <Route path="/auth" element={<AuthLayout />}>
        <Route index element={<Navigate to="/auth/login" replace />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Protected Admin Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />

        {/* Products */}
        <Route path="products" element={<ProductsListPage />} />
        <Route path="products/new" element={<ProductFormPage />} />
        <Route path="products/videos" element={<ProductVideosPage />} />
        <Route path="products/video-upload" element={<ProductVideoUploadPage />} />
        <Route path="products/rack-products" element={<RackProductsPage />} />
        <Route path="products/rack-products/new" element={<RackProductFormPage />} />
        <Route path="products/rack-products/:id/edit" element={<RackProductFormPage />} />
        <Route path="products/categories" element={<CategoriesPage />} />
        <Route path="products/subcategories" element={<SubCategoriesPage />} />
        <Route path="products/collections" element={<CollectionsPage />} />
        <Route path="products/:id" element={<ProductDetailPage />} />
        <Route path="products/:id/edit" element={<ProductFormPage />} />

        {/* Orders */}
        <Route path="orders" element={<OrdersListPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />

        {/* Customers */}
        <Route path="customers" element={<CustomersListPage />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />

        {/* Reviews & Ratings */}
        <Route path="reviews" element={<ReviewsPage />} />

        {/* Storefront */}
        <Route path="banners" element={<BannersPage />} />
        <Route path="banners/new" element={<BannerFormPage />} />
        <Route path="banners/:id/edit" element={<BannerFormPage />} />
        <Route path="announcements" element={<AnnouncementBarPage />} />
        <Route path="festival-offer" element={<FestivalOfferPage />} />
        <Route path="combos" element={<CombosPage />} />
        <Route path="franchise" element={<FranchiseEnquiriesPage />} />

        {/* Operations */}
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="coupons" element={<CouponsPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="reports" element={<ReportsPage />} />

        {/* Administration */}
        <Route path="staff" element={<StaffPage />} />
        <Route path="contact-leads" element={<ContactUsLeadsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
