import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sprout,
  ShoppingCart,
  Bell,
  Search,
  Menu,
  X,
  ChevronDown,
  LogOut,
  LayoutDashboard,
  Mic,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../lib/api';

const PRIMARY_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/equipment', label: 'Equipment' },
  { to: '/my-sales', label: 'My Sales', auth: true },
  { to: '/my-equipment', label: 'My Equipment', auth: true },
];

const TOOL_LINKS = [
  { to: '/welcome', label: 'What Do You Need?' },
  { to: '/community-garden', label: 'Community Gardens' },
  { to: '/seed-exchange', label: 'Seed Exchange' },
  { to: '/disease-detection', label: 'AI Crop Detection' },
  { to: '/weather', label: 'Weather & Alerts' },
  { to: '/market-prices', label: 'Market Prices' },
  { to: '/crop-calendar', label: 'Crop Calendar' },
  { to: '/soil-health', label: 'Soil Health' },
  { to: '/forum', label: 'Farmer Community' },
  { to: '/schemes', label: 'Govt. Schemes' },
];

export default function Navbar({ onOpenVoice }: { onOpenVoice: () => void }) {
  const { user, unreadCount, notifications, logout, markNotificationRead, markAllNotificationsRead } = useAuth();
  const { totalCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setToolsOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!searchOpen || query.trim().length < 2) {
      setResults(null);
      return;
    }
    const id = setTimeout(async () => {
      try {
        const { data } = await api.get('/smart/search', { params: { q: query.trim() } });
        setResults(data);
      } catch {
        setResults(null);
      }
    }, 250);
    return () => clearTimeout(id);
  }, [query, searchOpen]);

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-50 border-b border-forest/10 bg-forest text-white shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-display text-xl font-bold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage text-forest">
            <Sprout className="h-5 w-5" />
          </span>
          <span>
            Uzhavan<span className="text-harvest">Hub</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {PRIMARY_LINKS.filter((l) => !l.auth || user).map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                isActive(l.to)
                  ? 'bg-sage/25 text-mint'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              {l.label}
            </Link>
          ))}

          <div className="relative">
            <button
              onClick={() => setToolsOpen((o) => !o)}
              className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white"
            >
              Services <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {toolsOpen && (
              <div
                onMouseLeave={() => setToolsOpen(false)}
                className="absolute right-0 mt-2 w-56 rounded-2xl border border-forest/10 bg-white p-2 text-slate-800 shadow-card"
              >
                {TOOL_LINKS.map((t) => (
                  <Link
                    key={t.to}
                    to={t.to}
                    className="block rounded-xl px-3 py-2 text-sm font-medium hover:bg-mint/50 hover:text-forest"
                  >
                    {t.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5">
          <button onClick={() => setSearchOpen((v) => !v)} aria-label="Global search" className="rounded-full p-2 text-white/85 hover:bg-white/10">
            <Search className="h-4 w-4" />
          </button>

          <button onClick={onOpenVoice} aria-label="Open voice assistant" title="Voice Assistant" className="rounded-full p-2 text-white/85 hover:bg-sage/25 hover:text-mint">
            <Mic className="h-4 w-4" />
          </button>

          <Link to="/cart" aria-label="Shopping cart" className="relative rounded-full p-2 text-white/85 hover:bg-white/10">
            <ShoppingCart className="h-4 w-4" />
            {totalCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-harvest px-1 text-[10px] font-bold text-white">
                {totalCount}
              </span>
            )}
          </Link>

          {user && (
            <div className="relative">
              <button onClick={() => setNotifOpen((o) => !o)} aria-label="Notifications" className="relative rounded-full p-2 text-white/85 hover:bg-white/10">
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-forest/10 bg-white p-3 text-slate-800 shadow-card">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-semibold text-forest">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllNotificationsRead} className="flex items-center gap-1 text-xs font-semibold text-pine hover:underline">
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">You are all caught up!</p>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <button
                          key={n.id}
                          onClick={async () => {
                            if (!n.read) await markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={`w-full rounded-xl p-2.5 text-left transition ${n.read ? 'bg-slate-50 hover:bg-slate-100' : 'bg-mint/40 hover:bg-mint/70'}`}
                        >
                          <div className="text-xs font-semibold text-forest">{n.title}</div>
                          <div className="mt-0.5 text-xs text-slate-600">{n.message}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="hidden items-center gap-1.5 md:flex">
              <Link to="/dashboard" className="flex items-center gap-1.5 rounded-full bg-sage px-3.5 py-1.5 text-xs font-semibold text-forest hover:bg-sprout">
                <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                aria-label="Logout"
                className="rounded-full p-2 text-white/80 hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="rounded-full px-3.5 py-1.5 text-sm font-medium text-white/90 hover:bg-white/10">Login</Link>
              <Link to="/register" className="rounded-full bg-harvest px-4 py-1.5 text-sm font-semibold text-white hover:brightness-95">Register</Link>
            </div>
          )}

          <button onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu" className="rounded-full p-2 text-white lg:hidden">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Global Search Bar Dropdown */}
      {searchOpen && (
        <div ref={searchRef} className="border-t border-white/10 bg-pine px-4 py-3">
          <div className="mx-auto max-w-2xl">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Mango, Fertilizer, Tractor, Seeds, Gardens..."
                className="w-full rounded-full bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-harvest"
              />
              <button onClick={() => { setQuery(''); setSearchOpen(false); }} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            {results && (
              <div className="mt-2 grid max-h-80 gap-3 overflow-y-auto rounded-2xl bg-white p-4 text-slate-800 shadow-card sm:grid-cols-2">
                {[
                  { label: 'Products', items: results.products, to: '/marketplace' },
                  { label: 'Equipment', items: results.equipment, to: '/equipment' },
                  { label: 'Seeds', items: results.seeds, to: '/seed-exchange' },
                  { label: 'Gardens', items: results.gardens, to: '/community-garden' },
                ].map((group) => (
                  <div key={group.label}>
                    <div className="mb-1 text-xs font-bold uppercase text-pine">{group.label}</div>
                    {group.items?.length ? (
                      group.items.map((item: any) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(`${group.to}?q=${encodeURIComponent(item.name)}`);
                          }}
                          className="block w-full truncate rounded-lg px-2 py-1 text-left text-xs hover:bg-mint/40"
                        >
                          {item.name} · <span className="text-slate-400">{item.location}</span>
                        </button>
                      ))
                    ) : (
                      <div className="px-2 text-xs text-slate-400">No matches</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-forest px-4 pb-5 pt-3 lg:hidden">
          <div className="grid gap-1">
            {[...PRIMARY_LINKS.filter((l) => !l.auth || user), ...TOOL_LINKS].map((l) => (
              <Link key={l.to} to={l.to} className="rounded-xl px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10">
                {l.label}
              </Link>
            ))}
            <div className="my-2 border-t border-white/10" />
            {user ? (
              <>
                <Link to="/dashboard" className="rounded-xl bg-sage px-3 py-2 text-sm font-semibold text-forest">Dashboard</Link>
                <button onClick={() => { logout(); navigate('/'); }} className="rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-200 hover:bg-white/10">
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" className="btn-outline flex-1 border-white/30 bg-transparent text-white">Login</Link>
                <Link to="/register" className="btn-accent flex-1">Register</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
