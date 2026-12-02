import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Truck,
  BarChart3,
  Users,
  Boxes,
  LogOut,
  Menu,
  X,
  Shield,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  {
    label: "Overview",
    to: "/",
    icon: LayoutDashboard,
    roles: ["admin", "seller", "purchaser", "auditor"],
  },
  {
    label: "Products & Stock",
    to: "/products",
    icon: Package,
    roles: ["admin", "seller", "purchaser", "auditor"],
  },
  {
    label: "Sales & Refunds",
    to: "/sales",
    icon: ShoppingBag,
    roles: ["admin", "seller", "auditor"],
  },
  {
    label: "Purchases & Restock",
    to: "/purchases",
    icon: Truck,
    roles: ["admin", "purchaser", "auditor"],
  },
  {
    label: "Reports & Analytics",
    to: "/reports",
    icon: BarChart3,
    roles: ["admin", "auditor"],
  },
  {
    label: "Users & RBAC",
    to: "/users",
    icon: Users,
    roles: ["admin"],
  },
];

export default function DashboardLayout({ children }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) =>
    role ? item.roles.includes(role) : false,
  );

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const renderSidebarContent = () => (
    <div className="h-full flex flex-col justify-between p-4">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 py-2 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl btn-3d-primary flex items-center justify-center text-white">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 leading-none">
                E-Retail Pro
              </h2>
              <span className="text-[11px] font-medium text-slate-500">
                Retail & Stock OS
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? "btn-3d-primary text-white"
                      : "text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-xs"
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Session Card */}
      <div className="pt-4 border-t border-slate-200/80 space-y-3">
        <div className="well-3d rounded-2xl p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
              {(user?.name || user?.email || "U").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 truncate">
                {user?.name || "Workspace User"}
              </p>
              <div className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-md bg-indigo-100/90 text-indigo-700 text-[11px] font-bold uppercase">
                <Shield className="w-3 h-3" />
                <span>{role || "user"}</span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200/90 text-sm font-semibold shadow-2xs transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 p-4">
        <div className="card-3d rounded-3xl h-[calc(100vh-2rem)] sticky top-4">
          {renderSidebarContent()}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] card-3d rounded-r-3xl z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-slate-50/85 backdrop-blur-md border-b border-slate-200/70 px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl card-3d text-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                3D Retail Operations Suite
              </p>
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                {user?.email}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              API Connected (:5000)
            </span>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
