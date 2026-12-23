export type ThemeMode = 'light' | 'dark'

export type SortDirection = 'asc' | 'desc'

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

/* ---------------- Auth ---------------- */
export type StaffRole = 'Super Admin' | 'Store Manager' | 'Inventory Lead' | 'Support Agent' | 'Finance Analyst'

export interface AdminUser {
  id: string
  username?: string
  name: string
  email: string
  role: StaffRole
  avatarUrl?: string
  department: string
  lastLoginAt: string
}

export interface AuthSession {
  user: AdminUser
  accessToken: string
  refreshToken: string
}

/* ---------------- Products ---------------- */
export type ProductStatus = 'active' | 'draft' | 'archived' | 'out_of_stock'

export interface ColorVariantImage {
  url: string
  isPrimary: boolean
  position: number
  file?: File
  uploadKey?: string
}

export interface ProductColorVariant {
  id: string
  colorName: string
  colorCode: string
  isDefault: boolean
  images: ColorVariantImage[]
}

export interface ProductVariant {
  id: string
  name: string
  sku: string
  price: number
  stock: number
  reservedStock?: number
  attributes: Record<string, string>
}

export interface ProductCategory {
  id: string
  name: string
  slug: string
  description: string
  imageUrl?: string
  showOnHome?: boolean
  productCount: number
  status: 'active' | 'hidden'
}

export type SubCategorySizeType = 'alpha' | 'numeric' | 'free'
export type SubCategoryWearType = 'topwear' | 'bottomwear' | 'fullwear' | 'innerwear'

export interface ProductSubCategory {
  id: string
  name: string
  slug: string
  categoryId: string
  categoryName: string
  productType?: string
  subCategoryId?: string
  sizeType: SubCategorySizeType
  wearType: SubCategoryWearType
  gender: string[]
  imageUrl?: string
  showOnHome?: boolean
  displayOrder: number
  productCount: number
  status: 'active' | 'hidden'
}

export type CollectionSeason = 'summer' | 'winter' | 'all'

export interface ProductCollection {
  id: string
  name: string
  slug: string
  description: string
  season: CollectionSeason
  imageUrl?: string
  showOnHome?: boolean
  productCount: number
  status: 'active' | 'hidden'
}

export interface Product {
  id: string
  name: string
  slug: string
  sku: string
  categoryId: string
  categoryName: string
  productType?: string
  subCategoryId?: string
  brandId?: string
  brandName?: string
  gender?: string
  collectionId?: string
  collectionName?: string
  isNewArrival?: boolean
  isTopRated?: boolean
  isTrending?: boolean
  isBestSelling?: boolean
  isTopCategory?: boolean
  isFiftyPercentDiscount?: boolean
  description: string
  price: number
  compareAtPrice?: number
  costPerItem: number
  stock: number
  reservedStock?: number
  lowStockThreshold: number
  status: ProductStatus
  images: string[]
  productVideo?: {
    url: string
    originalName?: string
    uploadedAt?: string
  } | null
  colorVariants?: ProductColorVariant[]
  sizes?: string[]
  variants: ProductVariant[]
  tags: string[]
  salesCount: number
  rating: number
  createdAt: string
  updatedAt: string
}

/* ---------------- Orders ---------------- */
export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'return_requested'

export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded' | 'partially_refunded'

export interface OrderItem {
  id: string
  productId: string
  productName: string
  variantName?: string
  sku: string
  quantity: number
  unitPrice: number
  total: number
  imageUrl: string
}

export interface ShippingAddress {
  fullName: string
  phone: string
  line1: string
  line2?: string
  city: string
  state: string
  postalCode: string
  country: string
}

export interface Order {
  id: string
  orderNumber: string
  customerId: string
  customerName: string
  customerEmail: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: 'Credit Card' | 'Apple Pay' | 'UPI' | 'PayPal' | 'Bank Transfer'
  shippingMethod: 'Standard' | 'Express' | 'Next Day'
  trackingNumber?: string
  carrier?: string
  subtotal: number
  shippingCost: number
  tax: number
  discount: number
  total: number
  items: OrderItem[]
  shippingAddress: ShippingAddress
  notes?: string
  returnReason?: string
  refundAmount?: number
  createdAt: string
  updatedAt: string
}

/* ---------------- Customers ---------------- */
export type CustomerStatus = 'active' | 'vip' | 'blocked'

export interface CustomerActivity {
  id: string
  action: string
  detail: string
  timestamp: string
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  status: CustomerStatus
  ordersCount: number
  totalSpent: number
  averageOrderValue: number
  lastOrderAt: string
  joinedAt: string
  location: string
  tags: string[]
  activity: CustomerActivity[]
}

/* ---------------- Inventory ---------------- */
export type StockAdjustmentReason =
  | 'restock'
  | 'damaged'
  | 'returned'
  | 'audit_correction'
  | 'order_fulfillment'

export type StockMovementType =
  | 'stock_added'
  | 'stock_removed'
  | 'manual_adjustment'
  | 'order_reserved'
  | 'order_released'
  | 'order_returned'

export interface InventoryLog {
  id: string
  productId: string
  productName: string
  sku: string
  variantId?: string
  variantLabel?: string
  previousStock: number
  change: number
  newStock: number
  movementType?: StockMovementType
  reason: StockAdjustmentReason
  note: string
  performedBy: string
  createdAt: string
}

/* ---------------- Coupons ---------------- */
export type DiscountType = 'percentage' | 'fixed'
export type CouponStatus = 'active' | 'scheduled' | 'expired' | 'disabled'

export interface Coupon {
  id: string
  code: string
  description: string
  discountType: DiscountType
  discountValue: number
  minOrderAmount: number
  maxDiscountAmount?: number
  usageCount: number
  usageLimit: number
  startsAt: string
  expiresAt: string
  status: CouponStatus
}

/* ---------------- Payments ---------------- */
export type TransactionStatus = 'succeeded' | 'pending' | 'failed' | 'refunded'

export interface PaymentTransaction {
  id: string
  transactionId: string
  orderId: string
  orderNumber: string
  customerName: string
  customerEmail?: string
  itemsCount?: number
  productsSummary?: string
  amount: number
  gatewayAmount?: number
  fee: number
  netAmount: number
  currency: string
  method: string
  gateway: string
  status: TransactionStatus
  responseCode?: string
  responseMessage?: string
  paidAt?: string | null
  createdAt: string
}

/* ---------------- Staff & Roles ---------------- */
export type PermissionKey =
  | 'dashboard.view'
  | 'products.read'
  | 'products.write'
  | 'orders.read'
  | 'orders.manage'
  | 'customers.read'
  | 'inventory.manage'
  | 'coupons.manage'
  | 'payments.view'
  | 'reports.export'
  | 'staff.manage'
  | 'settings.edit'
  | 'audit.view'

export interface RoleDefinition {
  id: string
  name: StaffRole
  description: string
  memberCount: number
  permissions: PermissionKey[]
}

export interface StaffMember {
  id: string
  name: string
  email: string
  role: StaffRole
  department: string
  status: 'active' | 'invited' | 'suspended'
  lastActiveAt: string
  joinedAt: string
}

/* ---------------- Settings ---------------- */
export interface StoreSettings {
  general: {
    storeName: string
    supportEmail: string
    supportPhone: string
    currency: string
    timezone: string
    storeUrl: string
  }
  shipping: {
    freeShippingThreshold: number
    standardRate: number
    expressRate: number
    internationalEnabled: boolean
    defaultCarrier: string
    estimatedStandardDays?: number
    estimatedExpressDays?: number
    serviceablePincodes?: string[]
  }
  tax: {
    taxEnabled: boolean
    defaultTaxRate: number
    pricesIncludeTax: boolean
    taxIdNumber: string
  }
  payments: {
    stripeEnabled: boolean
    paypalEnabled: boolean
    codEnabled: boolean
    autoCapture: boolean
    upiEnabled?: boolean
    cardPaymentsEnabled?: boolean
  }
  returns?: {
    returnWindowDays?: number
    exchangesEnabled?: boolean
    refundMethod?: string
    cancellationWindowHours?: number
    returnConditions?: string
  }
  notifications: {
    orderConfirmationEmail: boolean
    lowStockAlerts: boolean
    dailyDigest: boolean
    slackWebhookEnabled: boolean
  }
  security: {
    twoFactorRequired: boolean
    sessionTimeoutMinutes: number
    ipAllowlistEnabled: boolean
  }
}

/* ---------------- Audit Logs ---------------- */
export type AuditCategory = 'auth' | 'product' | 'order' | 'settings' | 'staff' | 'coupon'

export interface AuditLog {
  id: string
  actorName: string
  actorEmail: string
  actorRole: StaffRole
  category: AuditCategory
  action: string
  target: string
  ipAddress: string
  userAgent: string
  status: 'success' | 'warning' | 'failed'
  createdAt: string
}

/* ---------------- Reviews & Ratings ---------------- */
export type ReviewStatus = 'approved' | 'pending' | 'rejected' | 'reported'

export interface ProductReview {
  id: string
  customerName: string
  customerEmail: string
  customerAvatar?: string
  productId: string
  productName: string
  productImage: string
  rating: 1 | 2 | 3 | 4 | 5
  title: string
  comment: string
  photos?: string[]
  status: ReviewStatus
  reportReason?: string
  verifiedPurchase: boolean
  createdAt: string
}

/* ---------------- Storefront Banners ---------------- */
export type BannerStatus = 'active' | 'scheduled' | 'draft' | 'expired'

export type BannerPlacement =
  | 'homepage_hero'
  | 'homepage_promo'
  | 'homepage_middle'
  | 'homepage_bottom'
  | 'category_page'
  | 'sale_promo'
  | 'login_banner'
  | 'navbar_menu_banner'

export type BannerType = 'hero' | 'promotional' | 'collection' | 'sale'

export interface StorefrontBanner {
  id: string
  title: string
  description?: string
  category?: string
  clothingItem?: string
  bannerType: BannerType
  desktopImage: string
  mobileImage: string
  heading?: string
  subheading?: string
  ctaText?: string
  ctaLink?: string
  hideOverlayContent: boolean
  placement: BannerPlacement
  navbarMenuSlot?: NavbarMenuBannerKey
  displayOrder: number
  startDate?: string
  endDate?: string
  enabled: boolean
  status: BannerStatus
  updatedAt: string
  source?: 'banner' | 'category_video'
}

export type NavbarMenuBannerKey = 'mens' | 'new_arrivals' | 'sale' | 'combos'

export interface NavbarMenuBanner {
  id: string
  key: NavbarMenuBannerKey
  title: string
  image: string
  mediaType?: 'image' | 'video'
  enabled: boolean
  updatedAt: string
}

/* ---------------- Dashboard ---------------- */
export type DateRangePreset = '7d' | '30d' | '90d' | '12m'

export interface RevenuePoint {
  label: string
  revenue: number
  orders: number
  profit: number
}
