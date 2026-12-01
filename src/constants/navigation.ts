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
    | 'History'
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
      { label: 'Orders', path: '/orders', iconName: 'ShoppingCart', badge: '6' },
      { label: 'Customers', path: '/customers', iconName: 'Users' },
      { label: 'Inventory', path: '/inventory', iconName: 'Warehouse' },
      { label: 'Coupons & Discounts', path: '/coupons', iconName: 'TicketPercent' },
      { label: 'Payments', path: '/payments', iconName: 'CreditCard' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Staff & Roles', path: '/staff', iconName: 'ShieldCheck' },
      { label: 'Settings', path: '/settings', iconName: 'Settings' },
      { label: 'Audit Logs', path: '/audit-logs', iconName: 'History' },
    ],
  },
]

export const ROUTE_LABELS: Record<string, string> = {
  '': 'Dashboard',
  products: 'Products',
  new: 'Add Product',
  edit: 'Edit Product',
  categories: 'Categories',
  orders: 'Orders',
  customers: 'Customers',
  inventory: 'Inventory',
  coupons: 'Coupons & Discounts',
  payments: 'Payments',
  reports: 'Reports & Analytics',
  staff: 'Staff & Roles',
  settings: 'Settings',
  'audit-logs': 'Audit Logs',
}
