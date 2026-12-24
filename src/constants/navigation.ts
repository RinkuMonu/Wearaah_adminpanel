
export interface NavItem {
  label: string
  path: string
  iconName:
    | 'LayoutDashboard'
    | 'Package'
    | 'ShoppingCart'
    | 'Users'
    | 'Warehouse'
    | 'TicketPercent'
    | 'CreditCard'
    | 'BarChart3'
    | 'ShieldCheck'
    | 'Settings'
    | 'Star'
    | 'Image'
    | 'Layers'
    | 'Video'
    | 'Flame'
    | 'MessageSquare'
    | 'Megaphone'
  badge?: string
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

export const SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', path: '/', iconName: 'LayoutDashboard' },
      { label: 'Reports & Analytics', path: '/reports', iconName: 'BarChart3' },
    ],
  },
  {
    title: 'Commerce',
    items: [
      { label: 'Products', path: '/products', iconName: 'Package' },
      { label: 'Product Videos', path: '/products/videos', iconName: 'Video' },
      { label: 'Rack Products', path: '/products/rack-products', iconName: 'Layers' },
      { label: 'Orders', path: '/orders', iconName: 'ShoppingCart', badge: '6' },
      { label: 'Customers', path: '/customers', iconName: 'Users' },
      { label: 'Reviews & Ratings', path: '/reviews', iconName: 'Star' },
      { label: 'Inventory', path: '/inventory', iconName: 'Warehouse' },
      { label: 'Coupons & Discounts', path: '/coupons', iconName: 'TicketPercent' },
      { label: 'Payments', path: '/payments', iconName: 'CreditCard' },
    ],
  },
  {
    title: 'Storefront',
    items: [
      { label: 'Banners', path: '/banners', iconName: 'Image' },
      { label: 'Announcement Bar', path: '/announcements', iconName: 'Megaphone' },
      { label: 'Festival Offer', path: '/festival-offer', iconName: 'Flame' },
      { label: 'Product Combos', path: '/combos', iconName: 'Layers' },
      { label: 'Franchise Enquiries', path: '/franchise', iconName: 'MessageSquare' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Staff & Roles', path: '/staff', iconName: 'ShieldCheck' },
      { label: 'Leads', path: '/contact-leads', iconName: 'MessageSquare' },
      { label: 'Settings', path: '/settings', iconName: 'Settings' },
    ],
  },
]

export const ROUTE_LABELS: Record<string, string> = {
  '': 'Dashboard',
  products: 'Products',
  new: 'Add Product',
  edit: 'Edit Product',
  categories: 'Categories',
  subcategories: 'Subcategories',
  collections: 'Collections',
  videos: 'Product Videos',
  'video-upload': 'Upload Video',
  'rack-products': 'Rack Products',
  orders: 'Orders',
  customers: 'Customers',
  reviews: 'Reviews & Ratings',
  inventory: 'Inventory',
  coupons: 'Coupons & Discounts',
  payments: 'Payments',
  banners: 'Banner Management',
  announcements: 'Announcement Bar',
  'festival-offer': 'Festival Offer',
  combos: 'Product Combos',
  franchise: 'Franchise Enquiries',
  reports: 'Reports & Analytics',
  staff: 'Staff & Roles',
  'contact-leads': 'Contact Us Leads',
  settings: 'Settings',
}
