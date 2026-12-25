import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/primitives';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Android', to: '/search?platform=android' },
  { label: 'Windows', to: '/search?platform=windows' },
  { label: 'Games', to: '/search?type=game' },
  { label: 'Premium', to: '/search?license=premium' },
  { label: 'Categories', to: '/categories' },
  { label: 'Updates', to: '/search?sort=latest' },
];

export function Header() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchValue, setSearchValue] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchValue.trim();
    setMobileSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 font-display text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#059669] text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3v12" />
              <path d="m7 10 5 5 5-5" />
              <path d="M5 19h14" />
            </svg>
          </span>
          <span>AppVault</span>
        </Link>

        {/* Center: Primary Navigation (Desktop) */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname + location.search === item.to ||
                  (item.to === '/categories' && location.pathname.startsWith('/category'));
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#0F172A] ${
                  active ? 'text-[#0F172A] font-semibold border-b-2 border-[#059669]' : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Search + Auth */}
        <div className="flex shrink-0 items-center gap-2.5">
          <form onSubmit={handleSearch} className="hidden md:flex relative w-48 xl:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search apps..."
              aria-label="Search apps and software"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
            />
          </form>

          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((prev) => !prev);
              setMobileMenuOpen(false);
            }}
            aria-label="Toggle search"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden"
          >
            <Search className="h-5 w-5" />
          </button>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={profile?.displayName || 'Account'}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <User className="h-4 w-4 text-slate-600" />
                )}
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {profile?.displayName || 'Account'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                        {profile?.displayName || 'Member'}
                      </p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                    </div>
                    <Link
                      to="/favorites"
                      onClick={() => setUserMenuOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Heart className="h-4 w-4 text-slate-400" />
                      Favorites
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <User className="h-4 w-4 text-slate-400" />
                      Profile
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#059669] hover:bg-emerald-50"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        setUserMenuOpen(false);
                        await signOut();
                        navigate('/');
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-slate-100 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <LogOut className="h-4 w-4 text-slate-400" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link to="/login" className="hidden sm:inline-flex">
              <Button variant="secondary" size="sm">
                Sign In
              </Button>
            </Link>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
              setMobileSearchOpen(false);
            }}
            aria-label="Toggle navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="search"
              autoFocus
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search apps, games, software..."
              className="h-11 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
            <Button type="submit" size="lg">
              Search
            </Button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav className="border-t border-slate-100 bg-white px-4 py-4 lg:hidden" aria-label="Mobile navigation">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-11 items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/search?sort=popular"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Trending
            </Link>
          </div>
          {!user && (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="secondary" className="w-full" size="lg">
                  Sign In / Sign Up
                </Button>
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
