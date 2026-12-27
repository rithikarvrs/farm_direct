import React, { useEffect, useState } from 'react';
import { MessageSquare, ThumbsUp, Flag, Plus, Send, ExternalLink, Landmark, Megaphone, X } from 'lucide-react';
import { api, formatRole, getApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ImageUploader from '../components/ImageUploader';
import { Spinner } from '../components/UI';

export function ForumPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Pest Control', content: '', imageUrl: '' });
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/forum', {
        params: { search: search.trim() || undefined, category: category !== 'All' ? category : undefined },
      });
      setPosts(data.posts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [category]);

  const createPost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/forum', form);
      toast('Discussion published!');
      setShowCreate(false);
      setForm({ title: '', category: 'Pest Control', content: '', imageUrl: '' });
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const toggleLike = async (id: string) => {
    if (!user) return toast('Log in to like posts.', 'info');
    await api.post(`/forum/${id}/like`);
    load();
  };

  const addReply = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!user) return toast('Log in to reply.', 'info');
    const txt = (replyText[id] || '').trim();
    if (!txt) return;
    await api.post(`/forum/${id}/comment`, { content: txt });
    setReplyText((prev) => ({ ...prev, [id]: '' }));
    load();
  };

  const reportPost = async (id: string) => {
    if (!user) return toast('Log in to report content.', 'info');
    const reason = window.prompt('Reason for reporting this post:');
    if (!reason || reason.trim().length < 4) return;
    try {
      await api.post(`/forum/${id}/report`, { reason });
      toast('Reported to administrators for moderation.');
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest sm:text-4xl">Farmer Community Forum</h1>
          <p className="mt-1 text-sm text-slate-600">Share real field experiences, ask questions, and learn organic practices together.</p>
        </div>
        {user && (
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> New Post
          </button>
        )}
      </div>

      <div className="card mb-6 space-y-3">
        <div className="flex gap-2">
          <input className="input flex-1" placeholder="Search discussions..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
          <button onClick={load} className="btn-primary px-5">Search</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Pest Control', 'Terrace Gardening', 'Organic Farming', 'Soil Care', 'Irrigation', 'General Farming'].map((c) => (
            <button key={c} onClick={() => setCategory(c)} className={`rounded-full px-3 py-1 text-xs font-semibold ${category === c ? 'bg-forest text-white' : 'bg-cream text-forest hover:bg-mint'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-5">
          {posts.map((p) => {
            const liked = user && (p.likes || []).includes(user.id);
            return (
              <div key={p.id} className="card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="badge bg-mint text-forest">{p.category}</span>
                    <h2 className="mt-1 font-display text-xl font-bold text-forest">{p.title}</h2>
                    <div className="text-xs text-slate-500">
                      Posted by <strong>{p.authorName}</strong> ({formatRole(p.authorRole)}) · {p.createdAt?.slice(0, 10)}
                    </div>
                  </div>
                  <button onClick={() => reportPost(p.id)} title="Report post" className="text-slate-400 hover:text-rose-600">
                    <Flag className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-slate-700">{p.content}</p>
                {p.imageUrl && <img src={p.imageUrl} alt="" className="max-h-72 w-full rounded-2xl object-cover" />}

                <div className="flex items-center gap-4 border-y border-slate-100 py-2 text-xs font-semibold">
                  <button onClick={() => toggleLike(p.id)} className={`flex items-center gap-1.5 ${liked ? 'text-pine' : 'text-slate-500 hover:text-forest'}`}>
                    <ThumbsUp className={`h-4 w-4 ${liked ? 'fill-sage text-pine' : ''}`} /> {(p.likes || []).length} Helpful
                  </button>
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <MessageSquare className="h-4 w-4" /> {(p.comments || []).length} Replies
                  </span>
                </div>

                <div className="space-y-2">
                  {(p.comments || []).map((c: any) => (
                    <div key={c.id} className="rounded-xl bg-cream/60 px-3.5 py-2.5 text-xs">
                      <span className="font-bold text-forest">{c.authorName}</span> <span className="text-slate-400">({formatRole(c.authorRole)})</span>
                      <p className="mt-0.5 text-slate-700">{c.content}</p>
                    </div>
                  ))}
                  {user && (
                    <form onSubmit={(e) => addReply(e, p.id)} className="flex gap-2 pt-1">
                      <input className="input flex-1 py-1.5 text-xs" placeholder="Write a helpful reply or solution..." value={replyText[p.id] || ''} onChange={(e) => setReplyText((prev) => ({ ...prev, [p.id]: e.target.value }))} />
                      <button type="submit" className="btn-outline px-3 py-1.5 text-xs"><Send className="h-3.5 w-3.5" /></button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={() => setShowCreate(false)}>
          <form onSubmit={createPost} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg space-y-3 rounded-3xl bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-forest">Ask or Share with Community</h2>
              <button type="button" onClick={() => setShowCreate(false)}><X className="h-5 w-5" /></button>
            </div>
            <div><label className="label">Title</label><input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option>Pest Control</option>
                <option>Terrace Gardening</option>
                <option>Organic Farming</option>
                <option>Soil Care</option>
                <option>Irrigation</option>
                <option>General Farming</option>
              </select>
            </div>
            <div><label className="label">Content / Question</label><textarea required rows={4} className="input" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
            <ImageUploader label="Optional Image" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} />
            <button type="submit" className="btn-primary w-full py-2.5">Publish Post</button>
          </form>
        </div>
      )}
    </div>
  );
}

export function SchemesPage() {
  const [schemes, setSchemes] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/schemes')
      .then((r) => {
        setSchemes(r.data.schemes || []);
        setAnnouncements(r.data.announcements || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-forest sm:text-4xl">Government Schemes & Farming Resources</h1>
        <p className="mt-1 text-sm text-slate-600">
          Reference directory linking directly to official Government of India and Tamil Nadu agriculture portals. Always verify eligibility on the official site.
        </p>
      </div>

      {announcements.length > 0 && (
        <div className="mb-6 space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="flex items-start gap-2.5 rounded-2xl border border-pine/20 bg-mint/40 p-3.5 text-xs text-forest">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-pine" />
              <div><strong>{a.title}:</strong> {a.message}</div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {schemes.map((s) => (
            <div key={s.id} className="card flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="badge bg-mint text-forest">{s.category}</span>
                  <Landmark className="h-4 w-4 text-pine" />
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-forest">{s.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.summary}</p>
                <div className="mt-3 space-y-1.5 rounded-xl bg-cream/60 p-3 text-xs text-slate-700">
                  <div><strong>Eligibility:</strong> {s.eligibility}</div>
                  <div><strong>Documents:</strong> {(s.documents || []).join(', ')}</div>
                  <div><strong>How to apply:</strong> {s.applicationInfo}</div>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[11px] text-slate-400">{s.lastUpdated}</span>
                <a href={s.officialUrl} target="_blank" rel="noreferrer" className="btn-primary px-4 py-1.5 text-xs">
                  Official Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
