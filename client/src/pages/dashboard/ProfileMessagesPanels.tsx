import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, User, Lock, History, MessageCircle } from 'lucide-react';
import { api, formatRole, getApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ImageUploader from '../../components/ImageUploader';

export function ProfilePanel() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    location: user?.location || '',
    farmName: user?.farmName || '',
    bio: user?.bio || '',
    avatarUrl: user?.avatarUrl || '',
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [activity, setActivity] = useState<any[]>([]);

  useEffect(() => {
    api.get('/auth/me').then((r) => setActivity(r.data.activity || [])).catch(() => {});
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', form);
      await refreshUser();
      toast('Profile updated successfully!');
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/change-password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      toast('Password updated!');
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={saveProfile} className="card space-y-3">
        <h3 className="flex items-center gap-2 font-display text-xl font-bold text-forest">
          <User className="h-5 w-5 text-pine" /> Profile Details
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Full Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        </div>
        <div><label className="label">Location</label><input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
        {user?.role === 'farmer' && (
          <div><label className="label">Farm Name</label><input className="input" value={form.farmName} onChange={(e) => setForm({ ...form, farmName: e.target.value })} /></div>
        )}
        <div><label className="label">Bio</label><textarea rows={2} className="input" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
        <ImageUploader label="Profile Picture" value={form.avatarUrl} onChange={(url) => setForm({ ...form, avatarUrl: url })} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn-primary">Save Profile</button>
          <Link to="/profile-setup" className="btn-outline text-xs">Edit Multi-Roles & Farm/Owner Details</Link>
          <Link to="/welcome" className="btn-outline text-xs">Update Needs</Link>
        </div>
      </form>

      <div className="space-y-6">
        <form onSubmit={changePassword} className="card space-y-3">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold text-forest">
            <Lock className="h-5 w-5 text-pine" /> Password Management
          </h3>
          <div><label className="label">Current Password</label><input required type="password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
          <div><label className="label">New Password (min 6 chars)</label><input required minLength={6} type="password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <button type="submit" className="btn-outline">Update Password</button>
        </form>

        <div className="card">
          <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-forest">
            <History className="h-4 w-4 text-pine" /> Recent Activity History
          </h3>
          <div className="max-h-56 space-y-1.5 overflow-y-auto text-xs">
            {activity.map((a) => (
              <div key={a.id} className="flex justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                <span><strong className="text-forest">{a.action}</strong> — {a.details}</span>
                <span className="shrink-0 text-slate-400">{a.createdAt?.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MessagesPanel() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [directory, setDirectory] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [partnerId, setPartnerId] = useState('');
  const [text, setText] = useState('');

  const load = async () => {
    const [d, m] = await Promise.all([api.get('/auth/directory'), api.get('/messages')]);
    setDirectory(d.data.users || []);
    setMessages(m.data.messages || []);
    if (!partnerId && d.data.users?.length) setPartnerId(d.data.users[0].id);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const thread = messages.filter(
    (m) =>
      (m.senderId === user?.id && m.recipientId === partnerId) ||
      (m.senderId === partnerId && m.recipientId === user?.id)
  );

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerId || !text.trim()) return;
    try {
      await api.post('/messages', { recipientId: partnerId, text: text.trim() });
      setText('');
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="card space-y-1.5">
        <h3 className="mb-2 flex items-center gap-2 font-display text-lg font-bold text-forest">
          <MessageCircle className="h-4 w-4 text-pine" /> Members
        </h3>
        {directory.map((u) => (
          <button
            key={u.id}
            onClick={() => setPartnerId(u.id)}
            className={`w-full rounded-xl p-2.5 text-left text-xs transition ${
              partnerId === u.id ? 'bg-forest text-white' : 'bg-cream/60 hover:bg-mint/50'
            }`}
          >
            <div className="font-semibold">{u.name}</div>
            <div className={partnerId === u.id ? 'text-mint' : 'text-slate-500'}>
              {formatRole(u.role)} · {u.location || 'India'}
            </div>
          </button>
        ))}
      </div>

      <div className="card flex h-[420px] flex-col md:col-span-2">
        <div className="mb-3 border-b border-slate-100 pb-2 font-semibold text-forest">
          Conversation with {directory.find((u) => u.id === partnerId)?.name || '—'}
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {thread.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-400">No messages yet. Say hello!</p>
          ) : (
            thread.map((m) => {
              const mine = m.senderId === user?.id;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-xs ${mine ? 'bg-forest text-white' : 'bg-cream text-slate-800'}`}>
                    <div>{m.text}</div>
                    <div className={`mt-1 text-[10px] ${mine ? 'text-mint/70' : 'text-slate-400'}`}>{m.createdAt?.slice(11, 16)}</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <form onSubmit={send} className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
          <input className="input flex-1" placeholder="Write a message..." value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="btn-primary px-4"><Send className="h-4 w-4" /></button>
        </form>
      </div>
    </div>
  );
}
