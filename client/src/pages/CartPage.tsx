import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, formatINR, getApiError, resolveImg } from '../lib/api';
import { Order } from '../types';
import { EmptyState } from '../components/UI';

export default function CartPage() {
  const { items, totalAmount, updateQty, removeItem, refreshCart } = useCart();
  const { user, refreshNotifications, refreshUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.address?.name || user?.name || '');
  const [phone, setPhone] = useState(user?.address?.phone || user?.phone || '');
  const [street, setStreet] = useState(user?.addressText || user?.address?.street || '');
  const [district, setDistrict] = useState(user?.district || user?.address?.district || user?.address?.city || '');
  const [state, setState] = useState(user?.state || user?.address?.state || 'Tamil Nadu');
  const [pincode, setPincode] = useState(user?.address?.pincode || '');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'UPI_DEMO' | 'CARD_DEMO'>('COD');
  const [placing, setPlacing] = useState(false);
  const [confirmedOrders, setConfirmedOrders] = useState<Order[] | null>(null);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Please log in to place your order.', 'info');
      navigate('/login');
      return;
    }
    setPlacing(true);
    try {
      const { data } = await api.post('/orders', {
        items: items.map((i) => ({ productId: i.product.id, qty: i.qty })),
        deliveryAddress: { name, phone, street, district, city: district, state, pincode },
        paymentMethod,
        clearCart: true,
      });
      await refreshCart();
      await refreshNotifications();
      await refreshUser();
      setConfirmedOrders(data.orders || []);
      toast(`Order confirmed! (${(data.orders || []).length} seller order(s) created)`);
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrders) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="card space-y-5 p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-sage" />
          <h1 className="font-display text-3xl font-bold text-forest">Order Confirmed!</h1>
          <p className="text-sm text-slate-600">
            Your order has been saved to the database and routed directly to each seller’s <strong>My Sales / Received Orders</strong> page.
          </p>
          <div className="space-y-3 text-left">
            {confirmedOrders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-sage/40 bg-mint/30 p-4 text-xs">
                <div className="flex justify-between font-bold text-forest">
                  <span>{o.orderCode}</span>
                  <span>{formatINR(o.totalAmount)}</span>
                </div>
                <div className="mt-1 text-slate-700">
                  Seller: {o.farmerName} ({o.farmName || o.farmerName}) · Status: <strong>{o.status}</strong>
                </div>
                <div className="mt-1 text-slate-600">
                  {(o.items || []).map((it) => `${it.name} ×${it.qty}`).join(', ')}
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/dashboard?tab=purchases" className="btn-primary">
              Track My Purchases <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/marketplace" className="btn-outline">Continue Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Your cart is empty"
          description="Browse mangoes, fresh produce, rice, dairy, and organic fertilizers directly from farmers."
          action={<Link to="/marketplace" className="btn-primary">Explore Marketplace</Link>}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 font-display text-3xl font-bold text-forest">Shopping Cart & Checkout</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {items.map(({ product, qty }) => (
            <div key={product.id} className="card flex flex-wrap items-center gap-4">
              <img src={resolveImg(product.imageUrl)} alt={product.name} className="h-20 w-24 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-forest">{product.name}</div>
                <div className="text-xs text-slate-500">
                  Seller: {product.farmerName} ({product.farmName || product.farmerName}) · {product.location}
                </div>
                <div className="mt-1 text-sm font-bold text-pine">{formatINR(product.price)} / {product.unit}</div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => updateQty(product.id, qty - 1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-100" aria-label="Decrease quantity">
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-bold">{qty}</span>
                <button onClick={() => updateQty(product.id, qty + 1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-100" aria-label="Increase quantity">
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="w-24 text-right font-bold text-forest">{formatINR(product.price * qty)}</div>
              <button onClick={() => removeItem(product.id)} aria-label="Remove item" className="text-rose-500 hover:text-rose-700">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <p className="text-xs text-slate-500">
            Note: Cart items are saved to your UzhavanHub account database when logged in, so they stay across logout & login.
          </p>
        </div>

        <form onSubmit={handleCheckout} className="card h-fit space-y-4">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-forest">
            <ShoppingBag className="h-5 w-5 text-pine" /> Checkout Details
          </h2>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="flex items-center gap-1.5 font-bold"><ShieldAlert className="h-4 w-4" /> Demo Payment Mode</div>
            <p className="mt-0.5">Real database orders & multi-seller splitting execute, with no real money charged.</p>
          </div>

          <div className="grid gap-3">
            <div><label className="label">Customer Name *</label><input required className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><label className="label">Phone Number *</label><input required className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            <div><label className="label">Delivery Address *</label><input required className="input" placeholder="House No., Street, Village" value={street} onChange={(e) => setStreet(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">District *</label><input required className="input" value={district} onChange={(e) => setDistrict(e.target.value)} /></div>
              <div><label className="label">State *</label><input required className="input" value={state} onChange={(e) => setState(e.target.value)} /></div>
            </div>
            <div><label className="label">Pincode</label><input className="input" value={pincode} onChange={(e) => setPincode(e.target.value)} /></div>
            <div>
              <label className="label">Payment Option</label>
              <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as any)}>
                <option value="COD">Cash on Delivery (Demo Order)</option>
                <option value="UPI_DEMO">UPI (Demo Mode — No Charge)</option>
                <option value="CARD_DEMO">Card (Demo Mode — No Charge)</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <div className="space-y-1 text-xs text-slate-600">
              {items.map((i) => (
                <div key={i.product.id} className="flex justify-between">
                  <span className="truncate pr-2">{i.product.name} ×{i.qty}</span>
                  <span>{formatINR(i.product.price * i.qty)}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-lg font-bold text-forest">
              <span>Total</span>
              <span>{formatINR(totalAmount)}</span>
            </div>
          </div>

          <button disabled={placing} type="submit" className="btn-accent w-full py-3">
            <CheckCircle2 className="h-4 w-4" /> {placing ? 'Placing Order…' : 'Place Order Now'}
          </button>
        </form>
      </div>
    </div>
  );
}
