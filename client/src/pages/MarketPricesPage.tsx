import React, { useEffect, useState } from 'react';
import { LineChart, Search, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart as RLineChart, Line } from 'recharts';
import { api, formatINR, getApiError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/UI';

export default function MarketPricesPage() {
  const { toast } = useToast();
  const [prices, setPrices] = useState<any[]>([]);
  const [meta, setMeta] = useState<{ isSample: boolean; source: string; lastUpdated: string }>({ isSample: true, source: '', lastUpdated: '' });
  const [loading, setLoading] = useState(true);
  const [crop, setCrop] = useState('');
  const [market, setMarket] = useState('');
  const [selected, setSelected] = useState<any>(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/smart/market-prices', {
        params: { crop: crop.trim() || undefined, market: market.trim() || undefined },
      });
      setPrices(data.prices || []);
      setMeta({ isSample: data.isSample, source: data.source, lastUpdated: data.lastUpdated });
      if (data.prices?.length) setSelected(data.prices[0]);
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const historyData = selected
    ? (selected.history || []).map((val: number, i: number) => ({ label: `D-${selected.history.length - 1 - i}`, price: val }))
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-5">
        <h1 className="font-display text-3xl font-bold text-forest sm:text-4xl">Agricultural Market Prices</h1>
        <p className="mt-1 text-sm text-slate-600">Compare modal, minimum, and maximum crop prices across regional markets.</p>
      </div>

      <div className={`mb-5 flex items-start gap-2 rounded-2xl p-3.5 text-xs font-medium ${meta.isSample ? 'border border-amber-200 bg-amber-50 text-amber-900' : 'border border-emerald-200 bg-emerald-50 text-emerald-900'}`}>
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <strong>Data Source:</strong> {meta.source} · <strong>Last Updated:</strong> {meta.lastUpdated || 'N/A'}
        </div>
      </div>

      <div className="card mb-6 grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search crop (e.g. Tomato, Paddy)" value={crop} onChange={(e) => setCrop(e.target.value)} />
        </div>
        <input className="input" placeholder="Search market / city (e.g. Erode)" value={market} onChange={(e) => setMarket(e.target.value)} />
        <button onClick={load} className="btn-primary">Search Prices</button>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card overflow-x-auto lg:col-span-2">
            <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-forest">
              <LineChart className="h-5 w-5 text-pine" /> Market Comparison Table
            </h2>
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5">Crop</th>
                  <th>Market</th>
                  <th>Unit</th>
                  <th className="text-right">Min</th>
                  <th className="text-right">Modal</th>
                  <th className="text-right">Max</th>
                  <th className="text-right">Date</th>
                </tr>
              </thead>
              <tbody>
                {prices.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelected(p)}
                    className={`cursor-pointer border-b border-slate-100 transition hover:bg-mint/30 ${selected?.id === p.id ? 'bg-mint/40 font-semibold' : ''}`}
                  >
                    <td className="py-2.5 text-forest">{p.crop}</td>
                    <td className="text-slate-600">{p.market}</td>
                    <td className="text-xs text-slate-500">{p.unit}</td>
                    <td className="text-right">{formatINR(p.minPrice)}</td>
                    <td className="text-right font-bold text-pine">{formatINR(p.modalPrice)}</td>
                    <td className="text-right">{formatINR(p.maxPrice)}</td>
                    <td className="text-right text-xs text-slate-500">{p.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-5">
            {selected && (
              <div className="card">
                <h3 className="font-display text-lg font-bold text-forest">{selected.crop} Trend</h3>
                <p className="mb-3 text-xs text-slate-500">{selected.market} (per {selected.unit})</p>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <RLineChart data={historyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="price" stroke="#1b4332" strokeWidth={2.5} dot={{ fill: '#f4a261' }} />
                    </RLineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className="card">
              <h3 className="mb-3 font-display text-lg font-bold text-forest">Modal Price Snapshot</h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={prices.slice(0, 6)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="crop" tick={{ fontSize: 9 }} interval={0} angle={-15} textAnchor="end" height={45} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="modalPrice" fill="#52b788" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
