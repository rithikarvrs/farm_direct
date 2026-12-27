import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Repeat, Plus, Search, MapPin, X, CheckCircle2, Trash2 } from 'lucide-react';
import { api, getApiError, resolveImg } from '../lib/api';
import { SeedExchange, SeedListing } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ImageUploader from '../components/ImageUploader';
import { EmptyState, Spinner, StatusBadge } from '../components/UI';

const CATEGORIES = [
  'All',
  'Vegetable Seeds',
  'Fruit Seeds',
  'Flower Seeds',
  'Traditional Seeds',
  'Organic Seeds',
  'Saplings',
];

export default function SeedExchangePage() {
  const [params] = useSearchParams();
  const { user, refreshNotifications } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<'browse' | 'exchanges'>('browse');
  const [seeds, setSeeds] = useState<SeedListing[]>([]);
  const [incoming, setIncoming] = useState<SeedExchange[]>([]);
  const [outgoing, setOutgoing] = useState<SeedExchange[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('q') || '');
  const [category, setCategory] = useState('All');

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Vegetable Seeds',
    quantity: '',
    location: '',
    exchangePreference: '',
    description: '',
    imageUrl: '',
  });

  const [swapTarget, setSwapTarget] = useState<SeedListing | null>(null);
  const [swapForm, setSwapForm] = useState({ offeredSeed: '', offeredQuantity: '', message: '' });

  const loadSeeds = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/seeds', {
        params: { search: search.trim() || undefined, category: category !== 'All' ? category : undefined },
      });
      setSeeds(data.seeds || []);
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadExchanges = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/seeds/exchanges/mine');
      setIncoming(data.incoming || []);
      setOutgoing(data.outgoing || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadSeeds();
  }, [category]);

  useEffect(() => {
    if (user) loadExchanges();
  }, [user]);

  const addSeed = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/seeds', form);
      toast('Seed listed for exchange!');
      setShowAdd(false);
      setForm({ name: '', category: 'Vegetable Seeds', quantity: '', location: '', exchangePreference: '', description: '', imageUrl: '' });
      loadSeeds();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const deleteSeed = async (id: string) => {
    try {
      await api.delete(`/seeds/${id}`);
      toast('Listing removed');
      loadSeeds();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const sendSwap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!swapTarget) return;
    try {
      await api.post(`/seeds/${swapTarget.id}/request`, swapForm);
      toast('Seed exchange request sent!');
      setSwapTarget(null);
      setSwapForm({ offeredSeed: '', offeredQuantity: '', message: '' });
      loadExchanges();
      refreshNotifications();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const updateExchange = async (id: string, status: string) => {
    try {
      await api.put(`/seeds/exchanges/${id}/status`, { status });
      toast(`Exchange marked ${status}`);
      loadExchanges();
      refreshNotifications();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest sm:text-4xl">Seed Exchange Platform</h1>
          <p className="mt-1 text-sm text-slate-600">
            Preserve heirloom biodiversity — offer, request, accept, and track peer-to-peer seed swaps.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTab('browse')} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === 'browse' ? 'bg-forest text-white' : 'bg-white text-forest border border-forest/20'}`}>
            Browse Seeds
          </button>
          {user && (
            <>
              <button onClick={() => { setTab('exchanges'); loadExchanges(); }} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === 'exchanges' ? 'bg-forest text-white' : 'bg-white text-forest border border-forest/20'}`}>
                My Exchanges ({incoming.length + outgoing.length})
              </button>
              <button onClick={() => setShowAdd(true)} className="btn-accent">
                <Plus className="h-4 w-4" /> List Seeds
              </button>
            </>
          )}
        </div>
      </div>

      {tab === 'browse' ? (
        <>
          <div className="card mb-6 space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input className="input pl-9" placeholder="Search tomato, traditional rice, moringa..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadSeeds()} />
              </div>
              <button onClick={loadSeeds} className="btn-primary px-5">Search</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button key={c} onClick={() => setCategory(c)} className={`rounded-full px-3 py-1 text-xs font-semibold ${category === c ? 'bg-forest text-white' : 'bg-cream text-forest hover:bg-mint'}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <Spinner />
          ) : seeds.length === 0 ? (
            <EmptyState title="No seeds listed yet" description="Be the first to share open-pollinated seeds or saplings!" />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {seeds.map((s) => (
                <div key={s.id} className="card flex flex-col overflow-hidden p-0">
                  <img src={resolveImg(s.imageUrl)} alt={s.name} className="h-44 w-full object-cover" />
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="badge bg-mint text-forest">{s.category}</span>
                      <span className="text-slate-500">{s.quantity}</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-forest">{s.name}</h3>
                    <p className="mt-1 text-xs text-slate-600">{s.description}</p>
                    <div className="mt-2 rounded-xl bg-cream/70 p-2.5 text-xs text-forest">
                      <strong>Looking for:</strong> {s.exchangePreference}
                    </div>
                    <div className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" /> {s.location} · By {s.ownerName}
                    </div>
                    <div className="mt-auto flex gap-2 pt-3">
                      {user?.id === s.ownerId ? (
                        <button onClick={() => deleteSeed(s.id)} className="btn-danger w-full py-2 text-xs">
                          <Trash2 className="h-3.5 w-3.5" /> Remove Listing
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            if (!user) return toast('Please log in to request a seed exchange.', 'info');
                            setSwapTarget(s);
                          }}
                          className="btn-sage w-full py-2 text-xs"
                        >
                          <Repeat className="h-3.5 w-3.5" /> Request Exchange
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card">
            <h2 className="mb-4 font-display text-xl font-bold text-forest">Incoming Swap Requests</h2>
            {incoming.length === 0 ? (
              <p className="text-sm text-slate-400">No incoming requests yet.</p>
            ) : (
              <div className="space-y-3">
                {incoming.map((ex) => (
                  <div key={ex.id} className="rounded-2xl border border-slate-100 bg-cream/50 p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-forest">{ex.seedName}</span>
                      <StatusBadge status={ex.status} />
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      <strong>{ex.requesterName}</strong> offers <strong>{ex.offeredSeed}</strong> ({ex.offeredQuantity})
                    </div>
                    {ex.message && <p className="mt-1 text-xs italic text-slate-500">“{ex.message}”</p>}
                    {ex.status === 'Pending' && (
                      <div className="mt-3 flex gap-2">
                        <button onClick={() => updateExchange(ex.id, 'Accepted')} className="btn-sage px-3 py-1 text-xs">Accept Swap</button>
                        <button onClick={() => updateExchange(ex.id, 'Rejected')} className="btn-danger px-3 py-1 text-xs">Reject</button>
                      </div>
                    )}
                    {ex.status === 'Accepted' && (
                      <button onClick={() => updateExchange(ex.id, 'Completed')} className="btn-primary mt-3 px-3 py-1 text-xs">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="mb-4 font-display text-xl font-bold text-forest">My Sent Requests</h2>
            {outgoing.length === 0 ? (
              <p className="text-sm text-slate-400">You have not requested any swaps yet.</p>
            ) : (
              <div className="space-y-3">
                {outgoing.map((ex) => (
                  <div key={ex.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-forest">{ex.seedName}</span>
                      <StatusBadge status={ex.status} />
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      Owner: {ex.ownerName} · You offered: <strong>{ex.offeredSeed}</strong> ({ex.offeredQuantity})
                    </div>
                    {ex.status === 'Pending' && (
                      <button onClick={() => updateExchange(ex.id, 'Cancelled')} className="btn-outline mt-2 px-3 py-1 text-xs">Cancel Request</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Seed Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={() => setShowAdd(false)}>
          <form onSubmit={addSeed} onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-3xl bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-forest">List Seeds for Exchange</h2>
              <button type="button" onClick={() => setShowAdd(false)}><X className="h-5 w-5" /></button>
            </div>
            <div><label className="label">Seed / Sapling Name</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Category</label>
                <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div><label className="label">Quantity</label><input required className="input" placeholder="e.g. 20 packets" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
            </div>
            <div><label className="label">Location</label><input required className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            <div><label className="label">What you want in exchange</label><input required className="input" placeholder="e.g. Marigold or okra seeds" value={form.exchangePreference} onChange={(e) => setForm({ ...form, exchangePreference: e.target.value })} /></div>
            <div><label className="label">Description</label><textarea rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <ImageUploader label="Seed Photo" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} />
            <button type="submit" className="btn-primary w-full py-2.5">Publish Seed Listing</button>
          </form>
        </div>
      )}

      {/* Request Swap Modal */}
      {swapTarget && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={() => setSwapTarget(null)}>
          <form onSubmit={sendSwap} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-forest">Propose Seed Swap</h2>
              <button type="button" onClick={() => setSwapTarget(null)}><X className="h-5 w-5" /></button>
            </div>
            <p className="text-xs text-slate-600">Requesting <strong>{swapTarget.name}</strong> from {swapTarget.ownerName}.</p>
            <div><label className="label">Seed You Offer</label><input required className="input" placeholder="e.g. Organic Amaranthus Seeds" value={swapForm.offeredSeed} onChange={(e) => setSwapForm({ ...swapForm, offeredSeed: e.target.value })} /></div>
            <div><label className="label">Quantity Offered</label><input required className="input" placeholder="e.g. 2 packets" value={swapForm.offeredQuantity} onChange={(e) => setSwapForm({ ...swapForm, offeredQuantity: e.target.value })} /></div>
            <div><label className="label">Message</label><textarea rows={2} className="input" value={swapForm.message} onChange={(e) => setSwapForm({ ...swapForm, message: e.target.value })} /></div>
            <button type="submit" className="btn-accent w-full py-2.5">Send Exchange Request</button>
          </form>
        </div>
      )}
    </div>
  );
}
