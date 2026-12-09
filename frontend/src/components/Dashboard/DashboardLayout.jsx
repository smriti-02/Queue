import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboardIcon,
  CalendarClockIcon,
  BarChart3Icon,
  SparklesIcon,
  UserCircleIcon,
  LogOutIcon,
  MenuIcon,
  XIcon,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const NAV_ITEMS = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboardIcon,
    end: true,
  },
  {
    to: "/dashboard/schedule",
    label: "Schedule Post",
    icon: CalendarClockIcon,
  },
  { to: "/dashboard/analytics", label: "Analytics", icon: BarChart3Icon },
  { to: "/dashboard/ai-generator", label: "AI Generator", icon: SparklesIcon },
  { to: "/dashboard/account", label: "Account", icon: UserCircleIcon },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-5 py-4 border-b border-line bg-white">
        <div className="flex items-center gap-2">
          <img src="/logo.svg" alt="logo" className="size-6" />
          <span className="text-lg font-medium font-serif text-slate-800">Queue</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(true)} className="text-slate-500 hover:text-slate-800">
          <MenuIcon className="size-6" />
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setIsMobileMenuOpen(false)} />
          <aside className="relative flex-1 max-w-xs w-full bg-white flex flex-col h-full border-r border-line">
            <div className="flex items-center justify-between px-6 py-5 border-b border-line">
              <div className="flex items-center gap-2">
                <img src="/logo.svg" alt="logo" className="size-7" />
                <span className="text-xl font-medium font-serif text-slate-800">Queue</span>
              </div>
              <button onClick={() => setIsMobileMenuOpen(false)} className="text-slate-500 hover:text-slate-800">
                <XIcon className="size-6" />
              </button>
            </div>
            
            <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary-light text-primary"
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    }`
                  }
                >
                  <item.icon className="size-4.5" />
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="px-3 py-5 border-t border-line">
              <div className="flex items-center gap-3 px-3.5 py-2 mb-2">
                <div className="size-8 rounded-full bg-primary-light flex items-center justify-center text-primary font-mono text-xs font-semibold">
                  {(user?.name || "U").slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-800 truncate">
                    {user?.name || "..."}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {user?.email || ""}
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 w-full"
              >
                <LogOutIcon className="size-4.5" />
                Log out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-line bg-white hidden md:flex flex-col">
        <div className="flex items-center gap-2 px-6 py-5 border-b border-line">
          <img src="/logo.svg" alt="logo" className="size-7" />
          <span className="text-xl font-medium font-serif text-slate-800">
            Queue
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary-light text-primary"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`
              }
            >
              <item.icon className="size-4.5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-5 border-t border-line">
          <div className="flex items-center gap-3 px-3.5 py-2 mb-2">
            <div className="size-8 rounded-full bg-primary-light flex items-center justify-center text-primary font-mono text-xs font-semibold">
              {(user?.name || "U").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-800 truncate">
                {user?.name || "..."}
              </div>
              <div className="text-xs text-slate-400 truncate">
                {user?.email || ""}
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 w-full"
          >
            <LogOutIcon className="size-4.5" />
            Log out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
