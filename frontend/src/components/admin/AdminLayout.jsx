import {
  Boxes,
  ExternalLink,
  FolderPlus,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  ShoppingBag,
  Tags,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BRAND_NAME } from '../../utils/constants';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/admin/products', icon: Package, end: true },
  { label: 'Add Product', to: '/admin/products/new', icon: PlusCircle, end: true },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes, end: true },
  { label: 'Categories', to: '/admin/categories', icon: Tags, end: true },
  { label: 'Add Category', to: '/admin/categories/new', icon: FolderPlus, end: true },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingBag, end: true },
];

export const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const renderNavLinks = (onNavigate) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-colors ${
                isActive
                  ? 'bg-champagne-beige text-deep-chocolate font-medium'
                  : 'text-warm-ivory/80 hover:bg-warm-ivory/10 hover:text-warm-ivory'
              }`
            }
          >
            <Icon size={17} />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-warm-ivory flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-deep-chocolate text-warm-ivory border-r border-muted-mocha/20">
        <div className="px-6 py-6 border-b border-warm-ivory/10">
          <Link to="/admin" className="block">
            <span className="font-display text-2xl tracking-[0.2em] text-warm-ivory">
              {BRAND_NAME}
            </span>
            <span className="block mt-1 text-[10px] uppercase tracking-[0.28em] text-champagne-beige">
              Atelier Admin
            </span>
          </Link>
        </div>

        {renderNavLinks()}

        <div className="border-t border-warm-ivory/10 p-4 space-y-3">
          <Link
            to="/"
            className="flex items-center justify-between rounded-xl border border-warm-ivory/15 px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-champagne-beige hover:bg-warm-ivory/10 transition-colors"
          >
            <span>View Storefront</span>
            <ExternalLink size={14} />
          </Link>

          <div className="px-2 pt-1">
            <p className="text-xs font-medium text-warm-ivory truncate">
              {user?.name || 'Admin'}
            </p>
            <p className="text-[11px] text-warm-ivory/60 truncate">
              {user?.email}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-warm-ivory/80 hover:bg-warm-ivory/10 hover:text-warm-ivory transition-colors"
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-deep-chocolate/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col bg-deep-chocolate text-warm-ivory shadow-2xl">
            <div className="flex items-center justify-between px-6 py-5 border-b border-warm-ivory/10">
              <div>
                <span className="font-display text-xl tracking-[0.2em] text-warm-ivory">
                  {BRAND_NAME}
                </span>
                <span className="block text-[9px] uppercase tracking-[0.26em] text-champagne-beige">
                  Atelier Admin
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="text-warm-ivory/80 hover:text-warm-ivory"
                aria-label="Close admin menu"
              >
                <X size={20} />
              </button>
            </div>

            {renderNavLinks(() => setSidebarOpen(false))}

            <div className="border-t border-warm-ivory/10 p-4 space-y-2">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center justify-between rounded-xl border border-warm-ivory/15 px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-champagne-beige"
              >
                <span>View Storefront</span>
                <ExternalLink size={14} />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-warm-ivory/80 hover:bg-warm-ivory/10"
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-soft-sand bg-warm-ivory/95 backdrop-blur-md px-4 sm:px-8 py-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex items-center gap-2 text-deep-chocolate"
            aria-label="Open admin navigation"
          >
            <Menu size={20} />
            <span className="font-display text-lg tracking-[0.18em]">
              {BRAND_NAME} ADMIN
            </span>
          </button>
          <Link
            to="/admin/products/new"
            className="rounded-full bg-deep-chocolate px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-warm-ivory"
          >
            + Product
          </Link>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

