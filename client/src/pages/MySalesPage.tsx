import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Phone, MapPin, Calendar, User } from 'lucide-react';
import { api, formatINR, getApiError, resolveImg } from '../lib/api';
import { Order } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import OrderTracker, { ORDER_STAGES } from '../components/OrderTracker';
import { EmptyState, Spinner, StatusBadge } from '../components/UI';

const FILTERS = [
  { id: 'all', label: 'All Orders' },
  { id: 'new', label: 'New Orders' },
  { id: 'processing', label: 'Processing' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default function MySalesPage({ embedded = false }: { embedded?: boolean }) {
  const { refreshNotifications } = useAuth();
  const { toast } = useToast();
  const [filter, setFilter] = useState('all');
  const [orders, setOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const load = async (activeFilter = filter) => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders/my-sales', { params: { filter: activeFilter } });
      setOrders(data.orders || []);
      setCounts(data.counts || {});
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
  }, [filter]);

  const updateStatus = async (order: Order, nextStatus: string) => {
    const deliveryPerson =
      nextStatus === 'Out for Delivery'
        ? window.prompt('Courier / Delivery Person Name (optional):', order.deliveryPerson || '') || ''
        : undefined;
    try {
      await api.put(`/orders/${order.id}/status`, { status: nextStatus, deliveryPerson });
      toast(`Order ${order.orderCode} updated to "${nextStatus}"`);
      await load(filter);
      refreshNotifications();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const downloadCsv = async () => {
    try {
      const resp = await api.get('/orders/export/csv', { responseType: 'blob' });
      const url = URL.createObjectURL(resp.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'uzhavanhub-my-sales.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast('Sales report downloaded (CSV)');
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className={embedded ? 'space-y-5' : 'mx-auto max-w-7xl px-4 py-8 space-y-5'}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={embedded ? 'font-display text-2xl font-bold text-forest' : 'font-display text-3xl font-bold text-forest sm:text-4xl'}>
            My Sales / Received Orders
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Orders placed for your listed products appear here automatically. Updating status notifies the customer instantly.
          </p>
        </div>
        <button onClick={downloadCsv} className="btn-outline text-xs">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filter === f.id ? 'bg-forest text-white shadow-soft' : 'bg-white text-forest border border-forest/15 hover:bg-mint/50'
            }`}
          >
            {f.label} ({counts[f.id] ?? 0})
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner text="Loading received orders…" />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders in this filter"
          description="List fresh products in the Marketplace to start receiving orders here."
          action={<Link to="/marketplace?mode=sell" className="btn-primary">Add Product Listing</Link>}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="card space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl font-bold text-forest">{o.orderCode}</span>
                    <StatusBadge status={o.status} />
                    <span className="badge bg-slate-100 text-slate-700">
                      Payment: {o.paymentStatus === 'demo_paid' ? 'Demo Paid' : 'COD Due'} ({o.paymentMethod})
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" /> Ordered on {new Date(o.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs uppercase text-slate-400">Total Amount</div>
                  <div className="font-display text-2xl font-bold text-forest">{formatINR(o.totalAmount)}</div>
                </div>
              </div>

              {/* Ordered Items */}
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase text-pine">Ordered Products</div>
                  {(o.items || []).map((it, idx) => (
                    <div key={idx} className="flex items-center gap-3 rounded-xl bg-cream/60 p-2.5 text-xs">
                      <img src={resolveImg(it.imageUrl)} alt={it.name} className="h-14 w-16 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-forest">{it.name}</div>
                        <div className="text-slate-600">
                          {formatINR(it.price)} / {it.unit} × <strong>{it.qty}</strong>
                        </div>
                      </div>
                      <div className="font-bold text-forest">{formatINR(it.subtotal)}</div>
                    </div>
                  ))}
                </div>

                {/* Customer Info */}
                <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
                  <div className="text-xs font-bold uppercase text-pine">Customer Delivery Details</div>
                  <div className="flex items-center gap-1.5 font-semibold text-forest">
                    <User className="h-3.5 w-3.5" /> {o.customerName}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-pine" /> {o.customerPhone}
                  </div>
                  <div className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine" />
                    <span>
                      {[o.deliveryAddress?.street, o.deliveryAddress?.district || o.deliveryAddress?.city, o.deliveryAddress?.state, o.deliveryAddress?.pincode]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </div>
                </div>
              </div>

              <OrderTracker status={o.status} />

              {/* Seller Status Update Controls */}
              {o.status !== 'Cancelled' && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">Update Order Status:</span>
                    <select
                      className="input w-48 py-1.5 text-xs font-semibold text-forest"
                      value={o.status === 'Pending' ? 'Order Received' : o.status === 'Accepted' ? 'Order Confirmed' : o.status}
                      onChange={(e) => updateStatus(o, e.target.value)}
                    >
                      {ORDER_STAGES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  {o.status !== 'Delivered' && (
                    <button
                      onClick={() => {
                        const normalized = o.status === 'Pending' ? 'Order Received' : o.status === 'Accepted' ? 'Order Confirmed' : o.status;
                        const nextIdx = ORDER_STAGES.indexOf(normalized as any) + 1;
                        if (nextIdx > 0 && nextIdx < ORDER_STAGES.length) {
                          updateStatus(o, ORDER_STAGES[nextIdx]);
                        }
                      }}
                      className="btn-sage px-4 py-1.5 text-xs"
                    >
                      Advance to Next Stage →
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
