import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UploadCloud, AlertTriangle, Loader2, Trash2, Leaf } from 'lucide-react';
import { api, getApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function DiseaseDetectionPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [cropHint, setCropHint] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const loadHistory = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/ai/history');
      setHistory(data.reports || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
  }, [user]);

  const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Please log in to submit leaf images and save reports.', 'info');
      return;
    }
    if (!file) {
      toast('Select a leaf image first.', 'error');
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append('image', file);
      form.append('cropHint', cropHint);
      const { data } = await api.post('/ai/detect', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data.report);
      toast(data.report.isDemoMode ? 'Educational demo report generated' : 'Analysis complete!');
      loadHistory();
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeReport = async (id: string) => {
    await api.delete(`/ai/history/${id}`);
    setHistory((h) => h.filter((x) => x.id !== id));
    toast('Report deleted');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-forest sm:text-4xl">AI Crop Disease Detection</h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload a clear plant leaf photograph for Gemini Vision analysis when configured, or clearly labelled educational demo mode.
        </p>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <strong>Important Honesty & Safety Notice:</strong> Results are preliminary educational information only — always verify diagnoses with your local agricultural extension officer or Krishi Vigyan Kendra (KVK). When <code>GEMINI_API_KEY</code> is not set in <code>server/.env</code>, this module transparently runs in <strong>LABELED DEMO MODE</strong> and never claims a real AI diagnosis occurred.
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={submit} className="card space-y-4">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-forest">
            <Leaf className="h-5 w-5 text-pine" /> Upload Leaf Image
          </h2>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-pine/30 bg-cream/60 p-8 text-center transition hover:border-forest hover:bg-mint/30">
            {preview ? (
              <img src={preview} alt="Leaf preview" className="h-56 w-full rounded-xl object-contain" />
            ) : (
              <>
                <UploadCloud className="h-10 w-10 text-pine" />
                <span className="mt-2 text-sm font-semibold text-forest">Click to choose a leaf photo</span>
                <span className="text-xs text-slate-500">JPG, PNG, or WEBP (max 5 MB)</span>
              </>
            )}
            <input type="file" accept="image/*" className="hidden" onChange={onSelectFile} />
          </label>

          <div>
            <label className="label">Crop / Symptom Hint (Optional)</label>
            <input
              className="input"
              placeholder="e.g. tomato leaf blight, chilli curl, gourd mildew"
              value={cropHint}
              onChange={(e) => setCropHint(e.target.value)}
            />
          </div>

          {!user ? (
            <Link to="/login" className="btn-accent w-full py-3">Log in to Analyze & Save History</Link>
          ) : (
            <button disabled={busy || !file} type="submit" className="btn-primary w-full py-3">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Leaf className="h-4 w-4" />}
              {busy ? 'Analyzing…' : 'Submit for Analysis'}
            </button>
          )}
        </form>

        <div className="card">
          <h2 className="font-display text-xl font-bold text-forest">Analysis Report</h2>
          {!result ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Upload a leaf image and submit to see structured symptoms, prevention, and treatment guidance.
            </p>
          ) : (
            <div className="mt-3 space-y-4">
              <div className={`rounded-xl p-3 text-xs font-semibold ${result.isDemoMode ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>
                Engine: {result.engine}
              </div>
              <div>
                <div className="text-xs font-bold uppercase text-pine">{result.crop}</div>
                <h3 className="font-display text-2xl font-bold text-forest">{result.condition}</h3>
                {result.confidenceNote && <p className="mt-1 text-xs text-slate-600">{result.confidenceNote}</p>}
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <strong className="text-forest">Possible Symptoms:</strong>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">
                    {(result.symptoms || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <strong className="text-forest">Preventive Suggestions:</strong>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">
                    {(result.prevention || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <strong className="text-forest">General Treatment Guidance:</strong>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">
                    {(result.treatment || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>
              <p className="rounded-xl bg-slate-100 p-3 text-[11px] text-slate-600">{result.disclaimer}</p>
            </div>
          )}
        </div>
      </div>

      {/* History */}
      {user && history.length > 0 && (
        <div className="card mt-8">
          <h2 className="mb-4 font-display text-xl font-bold text-forest">Previous Detection Reports</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((h) => (
              <div key={h.id} className="rounded-2xl border border-slate-100 bg-cream/50 p-3">
                <img src={h.imageUrl} alt={h.condition} className="h-32 w-full rounded-xl object-cover" />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className={`badge ${h.isDemoMode ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                    {h.isDemoMode ? 'Demo Mode' : 'Live AI'}
                  </span>
                  <button onClick={() => removeReport(h.id)} aria-label="Delete report" className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-1 font-semibold text-forest text-sm">{h.condition}</div>
                <div className="text-xs text-slate-500">{h.crop} · {h.createdAt?.slice(0, 10)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
