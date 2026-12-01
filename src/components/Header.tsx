import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardPlus,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Mic,
  Moon,
  MoreVertical,
  Recycle,
  ScrollText,
  Search,
  Settings,
  Shield,
  Sun,
  UserCircle2,
  UserPlus,
} from 'lucide-react';
import { ThemeMode, UserAccount } from '../types/gramconnect';
import { TranslationDictionary } from '../data/translations';

interface HeaderProps {
  t: TranslationDictionary;
  currentUser: UserAccount | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogout: () => void;
}

export const GramConnectLogoMark: React.FC<{ className?: string }> = ({
  className = 'h-8 w-8',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="1.5"
      y="1.5"
      width="33"
      height="33"
      rx="9"
      className="fill-[#0E9F6E]/12 stroke-[#0E9F6E]/40 dark:fill-[#19C37D]/14 dark:stroke-[#19C37D]/45"
      strokeWidth="1.5"
    />
    <path
      d="M8 24.5L18 11.5L28 24.5"
      className="stroke-[#0E9F6E] dark:stroke-[#19C37D]"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M13 24.5V19.5H23V24.5"
      className="stroke-[#0284C7] dark:stroke-[#38BDF8]"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="18" cy="11.5" r="2.2" className="fill-[#0284C7] dark:fill-[#38BDF8]" />
  </svg>
);

export const Header: React.FC<HeaderProps> = ({
  t,
  currentUser,
  theme,
  onToggleTheme,
  onLogout,
}) => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const isAuthorizedAdmin = Boolean(
    currentUser &&
      currentUser.role === 'admin' &&
      !currentUser.accessRevoked &&
      currentUser.isActive !== false,
  );

  // Close Three-Dot Menu automatically on route navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  // Close Three-Dot Menu on outside click or Escape key
  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const primaryNavItems: { to: string; label: string }[] = [
    { to: '/', label: 'Home' },
    { to: '/submit-complaint', label: 'Complaints' },
    { to: '/track-complaint', label: 'Track' },
    { to: '/clean-earn', label: 'Clean & Earn' },
    { to: '/schemes', label: 'Schemes' },
    { to: '/announcements', label: 'Announcements' },
    { to: '/development', label: 'Development' },
  ];

  const dropdownItems: {
    to: string;
    label: string;
    icon: React.ReactNode;
    section?: 'core' | 'admin';
  }[] = [
    { to: '/', label: 'Home', icon: <Home className="h-4 w-4" />, section: 'core' },
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="h-4 w-4" />,
      section: 'core',
    },
    {
      to: '/submit-complaint',
      label: 'Submit Complaint',
      icon: <ClipboardPlus className="h-4 w-4" />,
      section: 'core',
    },
    {
      to: '/track-complaint',
      label: 'Track Complaint',
      icon: <Search className="h-4 w-4" />,
      section: 'core',
    },
    {
      to: '/clean-earn',
      label: 'Clean & Earn',
      icon: <Recycle className="h-4 w-4" />,
      section: 'core',
    },
    {
      to: '/schemes',
      label: 'Government Schemes',
      icon: <ScrollText className="h-4 w-4" />,
      section: 'core',
    },
    {
      to: '/announcements',
      label: 'Announcements',
      icon: <Megaphone className="h-4 w-4" />,
      section: 'core',
    },
    {
      to: '/facilities',
      label: 'Public Facilities',
      icon: <Building2 className="h-4 w-4" />,
      section: 'core',
    },
    {
      to: '/development',
      label: 'Development Updates',
      icon: <BarChart3 className="h-4 w-4" />,
      section: 'core',
    },
    {
      to: '/profile',
      label: 'My Profile',
      icon: <UserCircle2 className="h-4 w-4" />,
      section: 'core',
    },
    {
      to: '/voice-assistant',
      label: 'Voice Assistant',
      icon: <Mic className="h-4 w-4" />,
      section: 'core',
    },
  ];

  const isRouteActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const portalTarget = isAuthorizedAdmin
    ? '/admin'
    : currentUser
      ? '/dashboard'
      : '/login';

  const portalLabel = isAuthorizedAdmin
    ? t.nav.adminConsole
    : currentUser
      ? t.nav.myPortal
      : 'Login';

  return (
    <header className="sticky top-0 z-40 border-b border-[#D8E2EE] bg-white/95 backdrop-blur-md transition-colors dark:border-[#1C2E4A] dark:bg-[#080F1C]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Mark + Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
        >
          <GramConnectLogoMark className="h-8 w-8 transition-transform duration-150 group-hover:scale-105" />
          <span className="font-display text-xl font-bold tracking-tight text-[#0B172A] dark:text-[#F8FAFC]">
            Gram<span className="text-[#0E9F6E] dark:text-[#19C37D]">Connect</span>
          </span>
        </Link>

        {/* Zone 2: Clean Single-Line Primary Website Navigation Links (Desktop) */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-4 xl:gap-5 text-[13px] xl:text-[13.5px] font-medium text-[#475569] dark:text-[#A7B3C5]"
        >
          {primaryNavItems.map((item) => {
            const active = isRouteActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#0B172A] dark:hover:text-[#F8FAFC] ${
                  active ? 'font-semibold text-[#0E9F6E] dark:text-[#19C37D]' : ''
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 -bottom-[21px] left-0 h-0.5 rounded-full bg-[#0E9F6E] dark:bg-[#19C37D]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Login/Portal + Register + Three-Dot Menu (⋮) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2EE] bg-[#F4F7FB] text-[#334155] transition-colors hover:border-[#0E9F6E] hover:text-[#0B172A] dark:border-[#223654] dark:bg-[#101B2D] dark:text-[#A7B3C5] dark:hover:border-[#38BDF8] dark:hover:text-[#F8FAFC] cursor-pointer shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#FBBF24]" />
            ) : (
              <Moon className="h-4 w-4 text-[#0284C7]" />
            )}
          </button>

          <Link
            to={portalTarget}
            className="hidden sm:inline-flex min-h-9 items-center justify-center rounded-lg bg-[#0E9F6E] px-3.5 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap shrink-0"
          >
            {portalLabel}
          </Link>

          {currentUser && (
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              className="hidden md:inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          )}

          {!currentUser && (
            <Link
              to="/register"
              className="hidden md:inline-flex min-h-9 items-center justify-center rounded-lg border border-[#CBD8E6] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B172A] transition-colors duration-150 hover:border-[#0284C7] hover:text-[#0284C7] dark:border-[#263C5E] dark:bg-[#152238] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap shrink-0"
            >
              Register
            </Link>
          )}

          {/* Three-Dot Menu (⋮) in Top-Right Corner */}
          <div ref={menuContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Open navigation menu"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              title="All Pages Menu"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0 ${
                menuOpen
                  ? 'border-[#0E9F6E] bg-[#0E9F6E]/10 text-[#0E9F6E] dark:border-[#19C37D] dark:bg-[#19C37D]/15 dark:text-[#19C37D]'
                  : 'border-[#D8E2EE] bg-white text-[#0B172A] hover:border-[#0284C7] hover:text-[#0284C7] dark:border-[#223654] dark:bg-[#101B2D] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]'
              }`}
            >
              <MoreVertical className="h-5 w-5" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="GramConnect Pages"
                className="absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-xl border border-[#D8E2EE] bg-white shadow-xl ring-1 ring-black/5 dark:border-[#243958] dark:bg-[#101B2D] dark:shadow-[0_22px_50px_-12px_rgba(3,8,20,0.85)]"
              >
                <div className="border-b border-[#E5EDF5] px-4 py-2.5 dark:border-[#1C2E4A]">
                  <div className="text-xs font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    Navigate GramConnect
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                    {currentUser
                      ? `Signed in as ${currentUser.name}`
                      : 'All village services & portals'}
                  </div>
                </div>

                <div className="max-h-[70vh] overflow-y-auto p-1.5">
                  {dropdownItems.map((item) => {
                    const active = isRouteActive(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-[#0E9F6E]/12 font-semibold text-[#0E9F6E] dark:bg-[#19C37D]/14 dark:text-[#19C37D]'
                            : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B172A] dark:text-[#CBD5E1] dark:hover:bg-[#152238] dark:hover:text-[#F8FAFC]'
                        }`}
                      >
                        <span className={active ? 'text-[#0E9F6E] dark:text-[#19C37D]' : 'text-[#64748B] dark:text-[#8A9BB2]'}>
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}

                  <div className="my-1.5 border-t border-[#E5EDF5] dark:border-[#1C2E4A]" />

                  {isAuthorizedAdmin ? (
                    <>
                      <Link
                        to="/admin"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isRouteActive('/admin') && !isRouteActive('/admin-management')
                            ? 'bg-[#0E9F6E]/12 font-semibold text-[#0E9F6E] dark:bg-[#19C37D]/14 dark:text-[#19C37D]'
                            : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B172A] dark:text-[#CBD5E1] dark:hover:bg-[#152238] dark:hover:text-[#F8FAFC]'
                        }`}
                      >
                        <Shield className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                        <span>Admin Dashboard</span>
                      </Link>
                      <Link
                        to="/admin-management"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isRouteActive('/admin-management')
                            ? 'bg-[#0E9F6E]/12 font-semibold text-[#0E9F6E] dark:bg-[#19C37D]/14 dark:text-[#19C37D]'
                            : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B172A] dark:text-[#CBD5E1] dark:hover:bg-[#152238] dark:hover:text-[#F8FAFC]'
                        }`}
                      >
                        <Settings className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                        <span>Admin Management</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <div className="px-3 pt-1 pb-1 text-[10px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#8A9BB2]">
                        Administrator Portal
                      </div>
                      <Link
                        to="/admin/login"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isRouteActive('/admin/login')
                            ? 'bg-[#0284C7]/12 font-semibold text-[#0284C7] dark:bg-[#38BDF8]/14 dark:text-[#38BDF8]'
                            : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B172A] dark:text-[#CBD5E1] dark:hover:bg-[#152238] dark:hover:text-[#F8FAFC]'
                        }`}
                      >
                        <Shield className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                        <span>Admin Login</span>
                      </Link>
                      <Link
                        to="/admin/register"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isRouteActive('/admin/register')
                            ? 'bg-[#0284C7]/12 font-semibold text-[#0284C7] dark:bg-[#38BDF8]/14 dark:text-[#38BDF8]'
                            : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B172A] dark:text-[#CBD5E1] dark:hover:bg-[#152238] dark:hover:text-[#F8FAFC]'
                        }`}
                      >
                        <UserPlus className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                        <span>Admin Registration</span>
                      </Link>
                    </>
                  )}

                  {currentUser && (
                    <div className="mt-1.5 border-t border-[#E5EDF5] pt-1.5 dark:border-[#1C2E4A]">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onLogout();
                        }}
                        className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/15 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
