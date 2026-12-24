
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Flame,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  TicketPercent,
  Users,
  Video,
  Warehouse,
  X,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { NavLink } from 'react-router-dom'
import { SIDEBAR_NAV_GROUPS, type NavItem } from '@/constants/navigation'
import { orderService } from '@/services/orderService'
import { useLayoutStore } from '@/store/useLayoutStore'
import { cn } from '@/utils/format'

const ICON_MAP: Record<NavItem['iconName'], typeof LayoutDashboard> = {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Warehouse,
  TicketPercent,
  CreditCard,
  BarChart3,
  ShieldCheck,
  Settings,
  Star,
  Image: ImageIcon,
  Layers,
  Video,
  Flame,
  MessageSquare,
  Megaphone,
}

function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { data: ordersSummary } = useQuery({
    queryKey: ['orders', 'sidebar-count'],
    queryFn: () => orderService.list({ page: 1, pageSize: 1 }),
    staleTime: 30_000,
  })

  return (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      {/* Brand */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-slate-100 dark:border-slate-800/80',
          collapsed ? 'justify-center px-2' : 'px-4',
        )}
      >
        <NavLink
          to="/"
          onClick={onNavigate}
          className={cn(
            'flex items-center overflow-hidden',
            collapsed ? 'justify-center' : 'gap-3',
          )}
        >
          <img
            src="/logo/wearaah-favicon.png"
            alt="Wearaah"
            className="h-9 w-9 shrink-0 rounded-xl object-contain shadow-xs"
          />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Wearaah
              </p>
              <p className="truncate text-[11px] font-medium text-slate-400">
                Commerce Admin
              </p>
            </div>
          )}
        </NavLink>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Main navigation"
        className={cn(
          'flex-1 overflow-y-auto py-4',
          collapsed ? 'space-y-4 px-2.5' : 'space-y-5 px-3',
        )}
      >
        {SIDEBAR_NAV_GROUPS.map((group, groupIdx) => (
          <div
            key={group.title}
            className={cn(
              'space-y-1',
              collapsed && groupIdx > 0 && 'border-t border-slate-100 pt-3 dark:border-slate-800/80',
            )}
          >
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.title}
              </p>
            )}

            {group.items.map((item) => {
              const Icon = ICON_MAP[item.iconName]
              const badge =
                item.path === '/orders'
                  ? ordersSummary !== undefined
                    ? String(ordersSummary.total)
                    : undefined
                  : item.badge

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group flex items-center rounded-xl text-sm font-medium transition-colors duration-150',
                      collapsed
                        ? 'mx-auto h-10 w-10 justify-center px-0'
                        : 'gap-3 px-2.5 py-2',
                      isActive
                        ? 'bg-brand-600 text-white shadow-xs dark:bg-brand-600 dark:text-white'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className="h-[18px] w-[18px] shrink-0" />

                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>

                          {badge && (
                            <span
                              className={cn(
                                'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300',
                              )}
                            >
                              {badge}
                            </span>
                          )}
                        </>
                      )}
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Footer status */}
      {!collapsed && (
        <div className="border-t border-slate-100 p-3 dark:border-slate-800/80">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/60">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Storefront Live
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                99.9%
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              API v1 • Spring Boot Ready
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export function Sidebar() {
  const {
    sidebarCollapsed,
    mobileSidebarOpen,
    toggleSidebar,
    setMobileSidebarOpen,
  } = useLayoutStore()

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'no-print relative hidden shrink-0 border-r border-slate-200/80 transition-[width] duration-200 dark:border-slate-800/90 lg:block',
          sidebarCollapsed ? 'w-[84px]' : 'w-64',
        )}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent collapsed={sidebarCollapsed} />

          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="absolute -right-3 top-5 z-20 inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition hover:border-brand-300 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileSidebarOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />

          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <SidebarContent
              collapsed={false}
              onNavigate={() => setMobileSidebarOpen(false)}
            />
          </aside>
        </div>
      )}
    </>
  )
}
