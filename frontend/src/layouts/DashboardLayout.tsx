import React, { useState, useRef, useEffect } from 'react';
import { Navigate, Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  LayoutDashboard, 
  Map, 
  Columns,
  FileSpreadsheet, 
  Bot, 
  User, 
  Settings, 
  LogOut, 
  Sun, 
  Moon, 
  Menu, 
  X, 
  Bell,
  ChevronDown,
  TrendingUp,
  History
} from 'lucide-react';

export const DashboardLayout: React.FC = () => {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="relative w-20 h-20">
          <div className="absolute top-0 left-0 w-full h-full border-4 border-indigo-500/20 rounded-full"></div>
          <div className="absolute top-0 left-0 w-full h-full border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Market Search', href: '/dashboard/search', icon: Map },
    { name: 'Compare', href: '/dashboard/compare', icon: Columns },
    { name: 'Reports', href: '/dashboard/reports', icon: FileSpreadsheet },
    { name: 'AI Advisor', href: '/dashboard/advisor', icon: Bot },
    { name: 'History', href: '/dashboard/history', icon: History },
    { name: 'Profile', href: '/dashboard/profile', icon: User },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
  ];

  const notifications = [
    { id: 1, text: "OSM scan coordinates validated successfully.", time: "2 mins ago" },
    { id: 2, text: "Opportunity scores updated for Tamil Nadu.", time: "1 hour ago" },
    { id: 3, text: "Report PDF exported successfully.", time: "1 day ago" }
  ];

  const isFullBleedPage = location.pathname === '/dashboard/search' || location.pathname === '/dashboard/advisor';

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${
      theme === 'dark' ? 'bg-grid-effect-dark text-slate-100' : 'bg-grid-effect-light text-slate-900'
    }`}>
      
      {/* Sticky White Header */}
      <header className="sticky top-0 z-40 h-16 w-full bg-white border-b border-slate-200/60 shadow-sm px-4 md:px-8 flex items-center justify-between transition-colors duration-200">
        
        {/* Left Side: Brand Logo and Mobile Toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl md:hidden text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
          >
            <Menu className="w-5.5 h-5.5" />
          </button>
          
          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-8.5 h-8.5 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 active:scale-95 transition-transform">
              <TrendingUp className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-slate-900 group-hover:text-emerald-600 transition-colors">
              Predictor<span className="text-emerald-600 font-medium">.io</span>
            </span>
          </Link>
        </div>

        {/* Middle Direct Navigation Options */}
        <nav className="hidden md:flex items-center gap-1.5">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`relative px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-200 active:scale-98 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Right Side: Notifications, Avatar */}
        <div className="flex items-center gap-3">

          {/* Notifications Dropdown */}
          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 relative transition-all hover:border-slate-300"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-white"></span>
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2.5 w-80 rounded-2xl bg-white border border-slate-200/80 shadow-xl overflow-hidden z-40 animate-scale-up text-slate-800">
                <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-900 flex justify-between items-center">
                  <span>Recent Activity Log</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-100">Live</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {notifications.map((notif) => (
                    <div key={notif.id} className="p-3.5 hover:bg-slate-50 transition-colors cursor-pointer">
                      <p className="text-[10px] text-slate-400 font-medium">{notif.time}</p>
                      <p className="text-xs mt-0.5 text-slate-700 leading-snug">{notif.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <span className="h-6 w-[1px] bg-slate-200"></span>

          {/* Profile Dropdown HUD */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-50 transition-all text-slate-700"
            >
              <img
                src={user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"}
                alt={user?.name}
                className="w-8 h-8 rounded-lg object-cover border border-slate-200"
              />
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2.5 w-56 rounded-2xl bg-white border border-slate-200/80 shadow-xl overflow-hidden z-40 animate-scale-up text-slate-800">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Signed in as</p>
                  <p className="text-sm font-bold text-slate-900 truncate mt-0.5">{user?.name}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
                <div className="p-1.5 space-y-0.5">
                  <Link
                    to="/dashboard/profile"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    My Profile
                  </Link>
                  <Link
                    to="/dashboard/settings"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all"
                  >
                    <Settings className="w-4 h-4 text-slate-400" />
                    System Settings
                  </Link>
                  <button
                    onClick={() => { setProfileDropdownOpen(false); logout(); }}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    Log Out
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* Main View Port - Conditional Full-Bleed for Market Search & AI Advisor */}
      <div className="flex-1 flex flex-col min-w-0">
        {isFullBleedPage ? (
          <main className="flex-1 flex flex-col w-full md:h-[calc(100vh-4rem)] md:overflow-hidden overflow-y-auto">
            <Outlet />
          </main>
        ) : (
          <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto animate-fade-in">
            <Outlet />
          </main>
        )}
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop Overlay */}
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}></div>
          
          <div className="fixed inset-y-0 left-0 w-64 bg-white flex flex-col border-r border-slate-200 text-slate-900 z-50 animate-scale-up">
            <div className="flex items-center justify-between h-16 px-6 border-b border-slate-100">
              <span className="text-base font-extrabold text-slate-900">
                Predictor<span className="text-emerald-600 font-semibold">.io</span>
              </span>
              <button 
                onClick={() => setMobileMenuOpen(false)} 
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <nav className="flex-1 px-4 py-6 space-y-1">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200 ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-100">
              <button
                onClick={() => { setMobileMenuOpen(false); logout(); }}
                className="flex items-center gap-3 w-full px-4 py-3 text-sm font-semibold rounded-xl text-rose-600 hover:bg-rose-50 transition-all"
              >
                <LogOut className="w-4.5 h-4.5" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardLayout;
