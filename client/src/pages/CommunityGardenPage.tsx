import React, { useEffect, useState } from 'react';
import { MapPin, Users, Plus, Send, Lightbulb, ExternalLink, X, Check } from 'lucide-react';
import { api, getApiError, resolveImg } from '../lib/api';
import { CommunityGarden } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ImageUploader from '../components/ImageUploader';
import { EmptyState, Spinner } from '../components/UI';

export default function CommunityGardenPage() {
  const { user, refreshNotifications } = useAuth();
  const { toast } = useToast();
  const [gardens, setGardens] = useState<CommunityGarden[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('All');
  const [active, setActive] = useState<CommunityGarden | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    name: '',
    type: 'Terrace Garden',
    location: '',
    description: '',
    imageUrl: '',
    lat: 11.0168,
    lng: 76.9558,
  });
  const [updateText, setUpdateText] = useState('');
  const [tipText, setTipText] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/gardens', {
        params: { search: search.trim() || undefined, type: type !== 'All' ? type : undefined },
      });
      setGardens(data.gardens || []);
      if (active) {
        const refreshed = (data.gardens || []).find((g: CommunityGarden) => g.id === active.id);
        if (refreshed) setActive(refreshed);
      }
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [type]);

  const createGarden = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/gardens', form);
      toast('Community garden created!');
      setShowCreate(false);
      setForm({ name: '', type: 'Terrace Garden', location: '', description: '', imageUrl: '', lat: 11.0168, lng: 76.9558 });
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const requestJoin = async (g: CommunityGarden) => {
    if (!user) {
      toast('Log in to join a community garden.', 'info');
      return;
    }
    try {
      await api.post(`/gardens/${g.id}/join`, { note: 'Excited to contribute and learn!' });
      toast('Membership request sent to coordinator!');
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const decideRequest = async (g: CommunityGarden, userId: string, decision: 'approve' | 'reject') => {
    try {
      await api.put(`/gardens/${g.id}/requests/${userId}`, { decision });
      toast(`Member request ${decision}d`);
      refreshNotifications();
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const postUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !updateText.trim()) return;
    try {
      await api.post(`/gardens/${active.id}/updates`, { content: updateText.trim() });
      setUpdateText('');
      toast('Activity update posted');
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const addTip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !tipText.trim()) return;
    try {
      await api.post(`/gardens/${active.id}/tips`, { tip: tipText.trim() });
      setTipText('');
      toast('Gardening tip added');
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  // Simple normalized coordinate projection for Tamil Nadu / South India interactive garden map
  const projectPin = (lat: number, lng: number) => {
    const x = Math.max(8, Math.min(92, ((lng - 76.0) / 4.5) * 100));
    const y = Math.max(10, Math.min(90, ((13.5 - lat) / 5.5) * 100));
    return { x, y };
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest sm:text-4xl">Community Garden Platform</h1>
          <p className="mt-1 text-sm text-slate-600">
            Connect with terrace gardeners, shared plots, composting hubs, and urban farms near you.
          </p>
        </div>
        {user && (
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Garden
          </button>
        )}
      </div>

      {/* Filters + Interactive Regional Map */}
      <div className="mb-6 grid gap-5 lg:grid-cols-3">
        <div className="card space-y-3 lg:col-span-2">
          <div className="flex flex-wrap gap-2">
            <input
              className="input flex-1"
              placeholder="Search gardens or city (e.g. Coimbatore, Thanjavur)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
            />
            <button onClick={load} className="btn-primary px-5">Search</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Terrace Garden', 'Community Plot', 'Urban Farm', 'School Garden'].map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${type === t ? 'bg-forest text-white' : 'bg-cream text-forest hover:bg-mint'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="card relative overflow-hidden bg-gradient-to-br from-emerald-50 to-mint p-4">
          <div className="mb-1 flex items-center justify-between text-xs font-bold text-forest">
            <span>Interactive Regional Map (Click a pin)</span>
            <span className="text-pine">{gardens.length} hubs</span>
          </div>
          <div className="relative h-36 rounded-xl border border-pine/20 bg-white/70">
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#2d6a4f 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
            {gardens.map((g) => {
              const { x, y } = projectPin(g.lat || 11.0, g.lng || 77.0);
              return (
                <button
                  key={g.id}
                  onClick={() => setActive(g)}
                  title={`${g.name} — ${g.location}`}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <MapPin className="h-6 w-6 fill-forest text-white drop-shadow transition group-hover:scale-125 group-hover:fill-harvest" />
                  <span className="pointer-events-none absolute left-1/2 top-6 hidden -translate-x-1/2 whitespace-nowrap rounded bg-forest px-1.5 py-0.5 text-[10px] text-white group-hover:block">
                    {g.location.split(',')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : gardens.length === 0 ? (
        <EmptyState title="No community gardens found" description="Start a terrace garden or community plot in your neighborhood!" />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {gardens.map((g) => {
            const isMember = user && g.members?.some((m) => m.userId === user.id);
            const isPending = user && g.pendingRequests?.some((r) => r.userId === user.id);
            return (
              <div key={g.id} className="card flex flex-col overflow-hidden p-0">
                <img src={resolveImg(g.imageUrl)} alt={g.name} className="h-44 w-full object-cover" />
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="badge bg-mint text-forest">{g.type}</span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Users className="h-3.5 w-3.5" /> {g.members?.length || 0} members
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-forest">{g.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{g.description}</p>
                  <div className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" /> {g.location}
                  </div>
                  <div className="mt-4 flex gap-2 pt-1">
                    <button onClick={() => setActive(g)} className="btn-outline flex-1 py-2 text-xs">
                      Open Hub
                    </button>
                    {isMember ? (
                      <span className="badge flex-1 justify-center bg-emerald-100 text-emerald-800">Joined ✓</span>
                    ) : isPending ? (
                      <span className="badge flex-1 justify-center bg-amber-100 text-amber-800">Pending</span>
                    ) : (
                      <button onClick={() => requestJoin(g)} className="btn-primary flex-1 py-2 text-xs">
                        Join
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Garden Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={() => setShowCreate(false)}>
          <form onSubmit={createGarden} onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-3xl bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-forest">Create Community Garden</h2>
              <button type="button" onClick={() => setShowCreate(false)}><X className="h-5 w-5" /></button>
            </div>
            <div><label className="label">Garden Name</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Type</label>
                <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option>Terrace Garden</option>
                  <option>Community Plot</option>
                  <option>Urban Farm</option>
                  <option>School Garden</option>
                </select>
              </div>
              <div><label className="label">Location</label><input required className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Latitude</label><input type="number" step="0.0001" className="input" value={form.lat} onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })} /></div>
              <div><label className="label">Longitude</label><input type="number" step="0.0001" className="input" value={form.lng} onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })} /></div>
            </div>
            <div><label className="label">Description</label><textarea rows={3} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <ImageUploader label="Garden Photo" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} />
            <button type="submit" className="btn-primary w-full py-2.5">Publish Garden Hub</button>
          </form>
        </div>
      )}

      {/* Garden Detail Drawer/Modal */}
      {active && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={() => setActive(null)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-3xl bg-white p-6 shadow-card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="badge bg-mint text-forest">{active.type}</span>
                <h2 className="mt-1 font-display text-2xl font-bold text-forest">{active.name}</h2>
                <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {active.location}</span>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${active.lat}&mlon=${active.lng}#map=14/${active.lat}/${active.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 font-semibold text-pine hover:underline"
                  >
                    Open in Map <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              <button onClick={() => setActive(null)} className="rounded-full p-2 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>

            <p className="text-sm text-slate-600">{active.description}</p>

            {/* Coordinator pending requests */}
            {user && (active.creatorId === user.id || user.role === 'admin') && active.pendingRequests?.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <h4 className="mb-2 text-xs font-bold uppercase text-amber-900">Pending Join Requests</h4>
                <div className="space-y-2">
                  {active.pendingRequests.map((r) => (
                    <div key={r.userId} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2.5 text-xs">
                      <div><strong>{r.name}</strong> — {r.note}</div>
                      <div className="flex gap-1.5">
                        <button onClick={() => decideRequest(active, r.userId, 'approve')} className="btn-sage px-2.5 py-1 text-xs"><Check className="h-3 w-3" /> Approve</button>
                        <button onClick={() => decideRequest(active, r.userId, 'reject')} className="btn-danger px-2.5 py-1 text-xs">Reject</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tips */}
            <div className="rounded-2xl bg-cream/70 p-4">
              <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-forest">
                <Lightbulb className="h-4 w-4 text-harvest" /> Community Gardening Tips
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {(active.tips || []).map((t, i) => <li key={i}>• {t}</li>)}
              </ul>
              {user && (
                <form onSubmit={addTip} className="mt-3 flex gap-2">
                  <input className="input flex-1 py-1.5 text-xs" placeholder="Share a terrace/organic gardening tip..." value={tipText} onChange={(e) => setTipText(e.target.value)} />
                  <button className="btn-outline px-3 py-1.5 text-xs" type="submit">Add Tip</button>
                </form>
              )}
            </div>

            {/* Updates */}
            <div>
              <h4 className="mb-2 text-sm font-bold text-forest">Activity Updates & Member Discussion</h4>
              {user && (
                <form onSubmit={postUpdate} className="mb-3 flex gap-2">
                  <input className="input flex-1" placeholder="Post an activity update or question..." value={updateText} onChange={(e) => setUpdateText(e.target.value)} />
                  <button className="btn-primary px-4" type="submit"><Send className="h-4 w-4" /></button>
                </form>
              )}
              <div className="space-y-2">
                {(active.updates || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No updates yet. Start the conversation!</p>
                ) : (
                  active.updates.map((u, i) => (
                    <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                      <div className="font-semibold text-forest">{u.authorName}</div>
                      <p className="mt-0.5 text-slate-600">{u.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
