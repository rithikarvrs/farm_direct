import React, { useEffect, useState } from 'react';
import { Shield, Trash2, Megaphone, Database } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api, formatINR, formatRole, getApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Spinner, StatusBadge } from '../../components/UI';

export default function AdminPanel() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [ann, setAnn] = useState({ title: '', message: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [ov, hl] = await Promise.all([api.get('/admin/overview'), api.get('/health')]);
      setData(ov.data);
      setHealth(hl.data);
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleUser = async (id: string) => {
    try {
      await api.put(`/admin/users/${id}/toggle`);
      toast('User status updated');
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const resolveReport = async (id: string, status: string) => {
    await api.put(`/admin/reports/${id}`, { status });
    toast(`Report marked ${status}`);
    load();
  };

  const deletePost = async (id: string) => {
    await api.delete(`/admin/forum/${id}`);
    toast('Forum post deleted');
    load();
  };

  const publishAnn = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/admin/announcements', ann);
    toast('Announcement published!');
    setAnn({ title: '', message: '' });
  };

  if (loading || !data) return <Spinner text="Loading admin console…" />;
  const s = data.stats;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-forest p-4 text-white">
        <div className="flex items-center gap-2 font-semibold">
          <Shield className="h-5 w-5 text-harvest" /> Admin Console & System Telemetry
        </div>
        {health && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="badge bg-white/15 text-mint"><Database className="h-3 w-3" /> DB: {health.database}</span>
            <span className="badge bg-white/15 text-mint">AI: {health.integrations?.aiDiseaseDetection}</span>
            <span className="badge bg-white/15 text-mint">Prices: {health.integrations?.marketPrices}</span>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Registered Users', val: s.totalUsers },
          { label: 'Products Listed', val: s.totalProducts },
          { label: 'Total Orders', val: s.totalOrders },
          { label: 'Gross Marketplace Value', val: formatINR(s.grossMarketplaceValue) },
          { label: 'Equipment Rentals', val: s.totalRentals },
          { label: 'Seed Exchanges', val: s.totalSeedExchanges },
          { label: 'Community Gardens', val: s.totalGardens },
          { label: 'Open Reports', val: s.openReports },
        ].map((k) => (
          <div key={k.label} className="card">
            <div className="text-xs font-semibold uppercase text-slate-500">{k.label}</div>
            <div className="mt-1 font-display text-2xl font-bold text-forest">{k.val}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card">
          <h3 className="mb-3 font-display text-lg font-bold text-forest">Users by Role</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.roleChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="role" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1b4332" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3 className="mb-3 font-display text-lg font-bold text-forest">Products by Category</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} angle={-15} textAnchor="end" height={45} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#52b788" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* User Management */}
      <div className="card overflow-x-auto">
        <h3 className="mb-3 font-display text-xl font-bold text-forest">Manage Users ({data.users.length})</h3>
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 uppercase text-slate-500">
              <th className="py-2">Name</th><th>Email</th><th>Role</th><th>Location</th><th>Status</th><th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.users.map((u: any) => (
              <tr key={u.id} className="border-b border-slate-100">
                <td className="py-2 font-semibold text-forest">{u.name}</td>
                <td>{u.email}</td>
                <td>{formatRole(u.role)}</td>
                <td>{u.location || '—'}</td>
                <td><StatusBadge status={u.isActive ? 'Approved' : 'Suspended'} /></td>
                <td className="text-right">
                  {u.role !== 'admin' && (
                    <button onClick={() => toggleUser(u.id)} className="text-xs font-semibold text-pine hover:underline">
                      {u.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Reports & Forum Moderation + Announcement */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card space-y-2.5">
          <h3 className="font-display text-lg font-bold text-forest">Reports & Complaints ({data.reports.length})</h3>
          {data.reports.length === 0 ? (
            <p className="text-xs text-slate-400">No complaints reported.</p>
          ) : (
            data.reports.map((r: any) => (
              <div key={r.id} className="rounded-xl bg-cream/60 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-forest">{r.targetType} · by {r.reporterName}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-1 text-slate-600">{r.reason}</p>
                {r.status !== 'Resolved' && (
                  <button onClick={() => resolveReport(r.id, 'Resolved')} className="btn-sage mt-2 px-3 py-1 text-[11px]">Mark Resolved</button>
                )}
              </div>
            ))
          )}
        </div>

        <div className="card space-y-3">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-forest">
            <Megaphone className="h-4 w-4 text-pine" /> Publish Announcement
          </h3>
          <form onSubmit={publishAnn} className="space-y-2.5">
            <input required className="input" placeholder="Announcement title" value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} />
            <textarea required rows={2} className="input" placeholder="Message displayed in Government Schemes & Resources portal" value={ann.message} onChange={(e) => setAnn({ ...ann, message: e.target.value })} />
            <button type="submit" className="btn-primary text-xs">Broadcast Announcement</button>
          </form>

          <div className="border-t border-slate-100 pt-3">
            <h4 className="mb-2 text-xs font-bold uppercase text-pine">Recent Forum Posts</h4>
            {data.forumPosts.slice(0, 4).map((fp: any) => (
              <div key={fp.id} className="flex items-center justify-between py-1 text-xs">
                <span className="truncate">{fp.title}</span>
                <button onClick={() => deletePost(fp.id)} className="text-rose-500 hover:text-rose-700" aria-label="Delete post"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
