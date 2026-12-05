import { useEffect, useRef, useState } from 'react'
import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ROUTE_LABELS } from '@/constants/navigation'
import { useAuthStore } from '@/store/useAuthStore'
import { useLayoutStore } from '@/store/useLayoutStore'
import { useThemeStore } from '@/store/useThemeStore'
import { cn } from '@/utils/format'

const QUICK_ROUTES = [
  { label: 'Dashboard Overview', path: '/' },
  { label: 'Products Catalog', path: '/products' },
  { label: 'Add New Product', path: '/products/new' },
  { label: 'Orders Management', path: '/orders' },
  { label: 'Customers Directory', path: '/customers' },
  { label: 'Inventory & Stock', path: '/inventory' },
  { label: 'Coupons & Discounts', path: '/coupons' },
  { label: 'Payments & Transactions', path: '/payments' },
  { label: 'Reports & Analytics', path: '/reports' },
  { label: 'Staff & Roles', path: '/staff' },
  { label: 'Store Settings', path: '/settings' },
  { label: 'Audit Logs', path: '/audit-logs' },
]

interface NotificationItem {
  id: string
  title: string
  detail: string
  time: string
  unread: boolean
  path: string
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    title: 'New order #WR-5012 placed',
    detail: 'Marcus Chen • $509.64 via Credit Card',
    time: '4m ago',
    unread: true,
    path: '/orders/ord-5012',
  },
  {
    id: 'n-2',
    title: 'Low stock alert: Court Low Sneaker',
    detail: 'Only 5 units remaining in warehouse',
    time: '38m ago',
    unread: true,
    path: '/inventory',
  },
  {
    id: 'n-3',
    title: 'Return requested on #WR-5008',
    detail: 'Liam Gallagher requested size exchange',
    time: '2h ago',
    unread: false,
    path: '/orders/ord-5008',
  },
]

export function Header() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { theme, toggleTheme } = useThemeStore()
  const setMobileSidebarOpen = useLayoutStore((s) => s.setMobileSidebarOpen)

  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS)

  const searchRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false)
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false)
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const segments = location.pathname.split('/').filter(Boolean)
  const unreadCount = notifications.filter((n) => n.unread).length

  const filteredQuickRoutes = QUICK_ROUTES.filter((r) =>
    r.label.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  )

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
  }

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/85 sm:px-6">
      {/* Left: Mobile toggle + Breadcrumbs */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs sm:flex">
          <Link
            to="/"
            className="font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            Admin
          </Link>
          {segments.length === 0 ? (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-semibold text-slate-900 dark:text-slate-100">Dashboard</span>
            </>
          ) : (
            segments.map((seg, idx) => {
              const path = '/' + segments.slice(0, idx + 1).join('/')
              const isLast = idx === segments.length - 1
              const label = ROUTE_LABELS[seg] ?? seg
              return (
                <span key={path} className="flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  {isLast ? (
                    <span className="max-w-[160px] truncate font-semibold text-slate-900 dark:text-slate-100">
                      {label}
                    </span>
                  ) : (
                    <Link
                      to={path}
                      className="font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                    >
                      {label}
                    </Link>
                  )}
                </span>
              )
            })
          )}
        </nav>
      </div>

      {/* Right: Global Search, Theme Toggle, Notifications, Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Global search */}
        <div ref={searchRef} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setSearchOpen(true)
            }}
            placeholder="Jump to page or search..."
            className="h-9 w-60 rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 transition focus:w-72 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:bg-slate-900"
          />

          {searchOpen && (
            <div className="animate-fade-in-scale absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Quick Navigation
              </p>
              {filteredQuickRoutes.length === 0 ? (
                <p className="px-2.5 py-3 text-xs text-slate-500">No matching pages.</p>
              ) : (
                <div className="max-h-64 overflow-y-auto">
                  {filteredQuickRoutes.map((route) => (
                    <button
                      key={route.path}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false)
                        setSearchQuery('')
                        navigate(route.path)
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span>{route.label}</span>
                      <span className="text-[10px] text-slate-400">{route.path}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-600 ring-2 ring-white dark:ring-slate-900" />
            )}
          </button>

          {notifOpen && (
            <div className="animate-fade-in-scale absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Notifications ({unreadCount})
                </span>
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] font-medium text-brand-600 hover:underline dark:text-brand-400 cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setNotifications((prev) =>
                        prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item)),
                      )
                      setNotifOpen(false)
                      navigate(n.path)
                    }}
                    className={cn(
                      'flex w-full items-start gap-2.5 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer',
                      n.unread && 'bg-brand-50/40 dark:bg-brand-500/5',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                        n.unread ? 'bg-brand-600' : 'bg-transparent',
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {n.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {n.detail}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">{n.time}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Profile dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white py-1 pl-1.5 pr-2.5 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 cursor-pointer"
          >
            <div className="brand-gradient flex h-7 w-7 items-center justify-center rounded-lg border border-blue-300/25 text-xs font-semibold text-white shadow-sm shadow-blue-950/25">
              {user?.name
                .split(' ')
                .map((n) => n[0])
                .join('') ?? 'EV'}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold leading-none text-slate-900 dark:text-slate-100">
                {user?.name ?? 'Elena Vance'}
              </p>
              <p className="mt-0.5 text-[10px] leading-none text-slate-500 dark:text-slate-400">
                {user?.role ?? 'Super Admin'}
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="animate-fade-in-scale absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {user?.name}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {user?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false)
                  navigate('/settings')
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5" />
                Store Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false)
                  navigate('/staff')
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                Roles & Permissions
              </button>
              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false)
                  logout()
                  navigate('/auth/login')
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
