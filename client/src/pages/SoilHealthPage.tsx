import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, AlertCircle, Sprout } from 'lucide-react';
import { api, getApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function SoilHealthPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({
    soilType: 'Red Soil',
    ph: 6.5,
    nitrogen: 180,
    phosphorus: 18,
    potassium: 140,
    location: user?.location || '',
    waterAvailability: 'Moderate',
  });
  const [report, setReport] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const loadHistory = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/smart/soil/history');
      setHistory(data.reports || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Please log in to analyze and save soil reports.', 'info');
      return;
    }
    try {
      const { data } = await api.post('/smart/soil/analyze', form);
      setReport(data.report);
      toast('Soil suitability report generated!');
      loadHistory();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-2 font-display text-3xl font-bold text-forest sm:text-4xl">Soil Health & Crop Suggestions</h1>
      <p className="mb-5 text-sm text-slate-600">
        Enter values from your Soil Health Card or lab test to receive tailored crop suitability and organic improvement guidance.
      </p>

      <div className="mb-6 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>No automated soil sensors are connected. Suggestions are calculated strictly from the values you enter manually.</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={submit} className="card space-y-4">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-forest">
            <FlaskConical className="h-5 w-5 text-pine" /> Enter Soil Parameters
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Soil Type</label>
              <select className="input" value={form.soilType} onChange={(e) => setForm({ ...form, soilType: e.target.value })}>
                <option>Red Soil</option>
                <option>Black Soil (Cotton)</option>
                <option>Alluvial Soil</option>
                <option>Sandy Loam</option>
                <option>Clay Loam</option>
                <option>Laterite Soil</option>
              </select>
            </div>
            <div>
              <label className="label">Water Availability</label>
              <select className="input" value={form.waterAvailability} onChange={(e) => setForm({ ...form, waterAvailability: e.target.value })}>
                <option>Low</option>
                <option>Moderate</option>
                <option>High</option>
              </select>
            </div>
            <div><label className="label">Soil pH (3–10)</label><input type="number" step="0.1" min={3} max={10} className="input" value={form.ph} onChange={(e) => setForm({ ...form, ph: Number(e.target.value) })} /></div>
            <div><label className="label">Location</label><input className="input" placeholder="e.g. Salem" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            <div><label className="label">Nitrogen (kg/ha)</label><input type="number" className="input" value={form.nitrogen} onChange={(e) => setForm({ ...form, nitrogen: Number(e.target.value) })} /></div>
            <div><label className="label">Phosphorus (kg/ha)</label><input type="number" className="input" value={form.phosphorus} onChange={(e) => setForm({ ...form, phosphorus: Number(e.target.value) })} /></div>
            <div><label className="label">Potassium (kg/ha)</label><input type="number" className="input" value={form.potassium} onChange={(e) => setForm({ ...form, potassium: Number(e.target.value) })} /></div>
          </div>
          {!user ? (
            <Link to="/login" className="btn-accent w-full py-3">Log in to Generate Report</Link>
          ) : (
            <button type="submit" className="btn-primary w-full py-3">Analyze Entered Values</button>
          )}
        </form>

        <div className="card space-y-4">
          <h2 className="font-display text-xl font-bold text-forest">Guidance Report</h2>
          {!report ? (
            <p className="py-12 text-center text-sm text-slate-400">Submit your soil values to view crop recommendations and improvement tips.</p>
          ) : (
            <div className="space-y-4 text-xs">
              <div>
                <strong className="flex items-center gap-1 text-sm text-forest"><Sprout className="h-4 w-4 text-pine" /> Suitable Crops</strong>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(report.suitableCrops || []).map((c: string) => (
                    <span key={c} className="badge bg-mint text-forest">{c}</span>
                  ))}
                </div>
              </div>
              <div>
                <strong className="text-forest">Soil Improvement Suggestions:</strong>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">{(report.improvements || []).map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
              </div>
              <div>
                <strong className="text-forest">Organic Farming Suggestions:</strong>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">{(report.organicSuggestions || []).map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
              </div>
              <div>
                <strong className="text-forest">Fertilizer Guidance:</strong>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">{(report.fertilizerGuidance || []).map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
              </div>
              <p className="rounded-xl bg-slate-100 p-3 text-[11px] text-slate-600">{report.note}</p>
            </div>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="card mt-8">
          <h3 className="mb-3 font-display text-lg font-bold text-forest">Saved Soil Reports</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((h) => (
              <div key={h.id} className="rounded-xl bg-cream/60 p-3 text-xs">
                <div className="font-bold text-forest">{h.soilType} · pH {h.ph}</div>
                <div className="text-slate-500">N: {h.nitrogen} · P: {h.phosphorus} · K: {h.potassium} ({h.waterAvailability} water)</div>
                <div className="mt-1 text-pine">Crops: {(h.suitableCrops || []).slice(0, 3).join(', ')}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
