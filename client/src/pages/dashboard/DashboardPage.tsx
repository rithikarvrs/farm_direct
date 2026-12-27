import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  User,
  ShoppingBag,
  Store,
  Package,
  ShoppingCart,
  Tractor,
  Calendar,
  Heart,
  Bell,
  Settings,
  Shield,
  CheckCheck,
  Edit3,
  MessageCircle,
} from 'lucide-react';
import { api, formatINR, formatRole, getApiError, resolveImg } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { Order, Product, RentalBooking } from '../../types';
import OrderTracker from '../../components/OrderTracker';
import { StatusBadge } from '../../components/UI';
import MySalesPage from '../MySalesPage';
import MyEquipmentPage from '../MyEquipmentPage';
import AdminPanel from './AdminPanel';
import { MessagesPanel, ProfilePanel } from './ProfileMessagesPanels';

const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: Store },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'purchases', label: 'My Purchases', icon: ShoppingBag },
  { id: 'sales', label: 'My Sales', icon: Store },
  { id: 'products', label: 'My Products', icon: Package },
  { id: 'cart', label: 'My Cart', icon: ShoppingCart },
  { id: 'equipment', label: 'My Equipment', icon: Tractor },
  { id: 'rentals', label: 'My Rentals', icon: Calendar },
  { id: 'wishlist', label: 'My Wishlist', icon: Heart },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'messages', label: 'Messages', icon: MessageCircle },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function DashboardPage() {
  const [params, setParams] = useSearchParams();
  const { user, notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useAuth();
  const { items: cartItems, totalAmount: cartTotal } = useCart();
  const { toast } = useToast();

  const isAdmin = user?.role === 'admin' || user?.roles?.includes('admin');
  const [tab, setTab] = useState(params.get('tab') || (isAdmin ? 'admin' : 'overview'));

  const [stats, setStats] = useState<any>({});
  const [myPurchases, setMyPurchases] = useState<Order[]>([]);
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [myRentals, setMyRentals] = useState<RentalBooking[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);

  const loadAll = async () => {
    try {
      const [st, pur, prd, rnt, wsh] = await Promise.all([
        api.get('/orders/dashboard-stats'),
        api.get('/orders/my-orders'),
        api.get('/products/mine'),
        api.get('/equipment/bookings/mine'),
        api.get('/products/wishlist/me'),
      ]);
      setStats(st.data.stats || {});
      setMyPurchases(pur.data.orders || []);
      setMyProducts(prd.data.products || []);
      setMyRentals(rnt.data.asRenter || []);
      setWishlist(wsh.data.products || []);
    } catch {
      // ignore initial
    }
  };

  useEffect(() => {
    loadAll();
  }, [tab]);

  useEffect(() => {
    const t = params.get('tab');
    if (t) setTab(t);
  }, [params]);

  const selectTab = (id: string) => {
    setTab(id);
    setParams({ tab: id });
  };

  const cancelPurchase = async (id: string) => {
    try {
      await api.put(`/orders/${id}/cancel`);
      toast('Order cancelled & stock restored');
      loadAll();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const navItems = isAdmin
    ? [{ id: 'admin', label: 'Admin Console', icon: Shield }, ...SECTIONS]
    : SECTIONS;

  const STAT_CARDS = [
    { label: 'Total Products Listed', val: stats.totalProductsListed ?? 0, tab: 'products' },
    { label: 'Total Products Sold', val: stats.totalProductsSold ?? 0, tab: 'sales' },
    { label: 'Total Orders Received', val: stats.totalOrdersReceived ?? 0, tab: 'sales' },
    { label: 'Total Purchases', val: stats.totalPurchases ?? 0, tab: 'purchases' },
    { label: 'Active Equipment Listings', val: stats.activeEquipmentListings ?? 0, tab: 'equipment' },
    { label: 'Active Rental Bookings', val: stats.activeRentalBookings ?? 0, tab: 'rentals' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap gap-1.5">
            {(user?.roles || [user?.role]).map((r) => (
              <span key={r} className="badge bg-mint text-forest">{formatRole(r)}</span>
            ))}
          </div>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-forest">
            {user?.name}’s Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/welcome" className="btn-outline text-xs">
            Change What I Need Today
          </Link>
          <Link to="/profile-setup" className="btn-primary text-xs">
            <Edit3 className="h-3.5 w-3.5" /> Edit Profile & Roles
          </Link>
        </div>
      </div>

      {/* 10+ Unified Sections Navigation */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => selectTab(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                active ? 'bg-forest text-white shadow-soft' : 'border border-forest/15 bg-white text-forest hover:bg-mint/50'
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
              {item.id === 'notifications' && unreadCount > 0 && (
                <span className="ml-0.5 rounded-full bg-rose-500 px-1.5 text-[10px] text-white">{unreadCount}</span>
              )}
              {item.id === 'cart' && cartItems.length > 0 && (
                <span className="ml-0.5 rounded-full bg-harvest px-1.5 text-[10px] text-white">{cartItems.length}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Overview Stats */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STAT_CARDS.map((card) => (
              <button
                key={card.label}
                onClick={() => selectTab(card.tab)}
                className="card text-left transition hover:-translate-y-0.5 hover:border-sage"
              >
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</div>
                <div className="mt-2 font-display text-3xl font-bold text-forest">{card.val}</div>
                <div className="mt-1 text-xs font-semibold text-pine">Open section →</div>
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Link to="/marketplace?mode=sell" className="card bg-mint/40 hover:border-forest">
              <div className="font-bold text-forest">+ Sell a Product</div>
              <div className="text-xs text-slate-600">Publish crops, fruits, or fertilizers</div>
            </Link>
            <Link to="/marketplace" className="card bg-amber-50 hover:border-harvest">
              <div className="font-bold text-forest">Buy Products</div>
              <div className="text-xs text-slate-600">Search mangoes, rice, veggies & inputs</div>
            </Link>
            <Link to="/equipment?mode=list" className="card bg-sky-50 hover:border-sky-400">
              <div className="font-bold text-forest">+ List Equipment</div>
              <div className="text-xs text-slate-600">Rent out tractors, tillers & sprayers</div>
            </Link>
            <Link to="/equipment" className="card bg-cream hover:border-pine">
              <div className="font-bold text-forest">Rent Equipment</div>
              <div className="text-xs text-slate-600">Book verified machines near you</div>
            </Link>
          </div>
        </div>
      )}

      {tab === 'admin' && isAdmin && <AdminPanel />}
      {tab === 'sales' && <MySalesPage embedded />}
      {tab === 'equipment' && <MyEquipmentPage embedded />}

      {tab === 'purchases' && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-forest">My Purchases ({myPurchases.length})</h2>
          {myPurchases.length === 0 ? (
            <div className="card py-10 text-center text-sm text-slate-500">
              No purchases yet. <Link to="/marketplace" className="font-semibold text-pine underline">Browse Marketplace</Link>
            </div>
          ) : (
            myPurchases.map((o) => (
              <div key={o.id} className="card space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="font-display text-lg text-forest">{o.orderCode}</strong>
                    <span className="ml-2 text-xs text-slate-500">Seller: {o.farmerName} ({o.farmName || o.farmerName})</span>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <div className="text-xs text-slate-700">
                  {(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(', ')} — <strong>{formatINR(o.totalAmount)}</strong>
                </div>
                <div className="text-[11px] text-amber-800">{o.paymentModeLabel}</div>
                <OrderTracker status={o.status} />
                {['Order Received', 'Order Confirmed', 'Pending', 'Accepted'].includes(o.status) && (
                  <button onClick={() => cancelPurchase(o.id)} className="btn-outline border-rose-200 px-3 py-1 text-xs text-rose-700 hover:bg-rose-50">
                    Cancel Order
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-forest">My Listed Products ({myProducts.length})</h2>
            <Link to="/marketplace?mode=sell" className="btn-primary text-xs">+ Manage / Add Products</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myProducts.map((p) => (
              <div key={p.id} className="card flex items-center gap-3 p-3">
                <img src={resolveImg(p.imageUrl)} alt={p.name} className="h-16 w-20 rounded-xl object-cover" />
                <div className="min-w-0 flex-1 text-xs">
                  <div className="truncate font-bold text-forest">{p.name}</div>
                  <div className="text-pine">{formatINR(p.price)}/{p.unit} · Stock: {p.stock}</div>
                </div>
                <StatusBadge status={p.available === false ? 'Unavailable' : 'Approved'} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'cart' && (
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-forest">My Cart ({cartItems.length} items)</h2>
            <Link to="/cart" className="btn-accent text-xs">Go to Checkout →</Link>
          </div>
          {cartItems.length === 0 ? (
            <p className="text-sm text-slate-500">Cart is empty. <Link to="/marketplace" className="text-pine underline">Shop products</Link></p>
          ) : (
            <>
              {cartItems.map((i) => (
                <div key={i.product.id} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm">
                  <span>{i.product.name} × {i.qty}</span>
                  <strong>{formatINR(i.product.price * i.qty)}</strong>
                </div>
              ))}
              <div className="text-right font-display text-xl font-bold text-forest">Total: {formatINR(cartTotal)}</div>
            </>
          )}
        </div>
      )}

      {tab === 'rentals' && (
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-forest">My Equipment Rentals ({myRentals.length})</h2>
            <Link to="/equipment" className="btn-primary text-xs">Rent Equipment</Link>
          </div>
          {myRentals.length === 0 ? (
            <p className="text-sm text-slate-500">No rentals booked yet.</p>
          ) : (
            myRentals.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <strong className="text-forest">{b.bookingCode}</strong> · {b.equipmentName} (Owner: {b.ownerName}) · {b.startDate} → {b.endDate} · <strong>{formatINR(b.totalCost)}</strong>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {wishlist.length === 0 ? (
            <div className="card col-span-full py-10 text-center text-sm text-slate-500">
              Your wishlist is empty. Save products from the Marketplace!
            </div>
          ) : (
            wishlist.map((p) => (
              <Link key={p.id} to="/marketplace" className="card p-3 hover:border-sage">
                <img src={resolveImg(p.imageUrl)} alt={p.name} className="h-32 w-full rounded-xl object-cover" />
                <div className="mt-2 truncate font-semibold text-forest">{p.name}</div>
                <div className="text-xs font-bold text-pine">{formatINR(p.price)} / {p.unit}</div>
              </Link>
            ))
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-forest">Notifications ({unreadCount} unread)</h2>
            {unreadCount > 0 && (
              <button onClick={markAllNotificationsRead} className="btn-outline text-xs">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-400">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => !n.read && markNotificationRead(n.id)}
                className={`block w-full rounded-xl p-3.5 text-left text-xs transition ${
                  n.read ? 'bg-slate-50' : 'border border-sage/40 bg-mint/40'
                }`}
              >
                <div className="font-bold text-forest">{n.title}</div>
                <div className="mt-0.5 text-slate-600">{n.message}</div>
              </button>
            ))
          )}
        </div>
      )}

      {tab === 'messages' && <MessagesPanel />}
      {(tab === 'profile' || tab === 'settings') && <ProfilePanel />}
    </div>
  );
}
