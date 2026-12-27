import React, { useEffect, useState } from 'react';
import { CloudSun, Droplets, Wind, CloudRain, Search, AlertTriangle, Sprout } from 'lucide-react';
import { api, getApiError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/UI';

export default function WeatherPage() {
  const { toast } = useToast();
  const [city, setCity] = useState('Coimbatore');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async (targetCity = city) => {
    setLoading(true);
    try {
      const res = await api.get('/smart/weather', { params: { city: targetCity } });
      setData(res.data);
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load('Coimbatore');
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest sm:text-4xl">Weather & Farming Alerts</h1>
          <p className="mt-1 text-sm text-slate-600">Location-based weather forecasts with practical field advisories.</p>
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); load(city); }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input className="input pl-9" placeholder="Enter city..." value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <button className="btn-primary px-5" type="submit">Check</button>
        </form>
      </div>

      {loading ? (
        <Spinner text="Fetching weather…" />
      ) : data ? (
        <div className="space-y-6">
          <div className={`rounded-2xl px-4 py-2.5 text-xs font-semibold ${data.isSample ? 'border border-amber-200 bg-amber-50 text-amber-900' : 'border border-emerald-200 bg-emerald-50 text-emerald-900'}`}>
            Source: {data.source}
            {data.updatedAt && ` · Updated: ${new Date(data.updatedAt).toLocaleString()}`}
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="card bg-gradient-to-br from-forest to-pine p-6 text-white md:col-span-2">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-mint">{data.location}</div>
                  <div className="mt-2 font-display text-5xl font-bold">{data.current.temperature}°C</div>
                  <div className="mt-1 text-base text-sprout">{data.current.condition}</div>
                </div>
                <CloudSun className="h-16 w-16 text-harvest" />
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/15 pt-4 text-xs">
                <div className="flex items-center gap-2"><Droplets className="h-4 w-4 text-mint" /> Humidity: <strong>{data.current.humidity}%</strong></div>
                <div className="flex items-center gap-2"><Wind className="h-4 w-4 text-mint" /> Wind: <strong>{data.current.windSpeed} km/h</strong></div>
                <div className="flex items-center gap-2"><CloudRain className="h-4 w-4 text-mint" /> Rain: <strong>{data.current.rainChance}%</strong></div>
              </div>
            </div>

            <div className="card space-y-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-forest">
                <AlertTriangle className="h-5 w-5 text-harvest" /> Weather Alerts
              </h2>
              {data.alerts?.length ? (
                data.alerts.map((a: string, i: number) => (
                  <div key={i} className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">{a}</div>
                ))
              ) : (
                <p className="text-xs text-slate-500">No severe weather alerts for this location.</p>
              )}
              <h3 className="flex items-center gap-1.5 pt-2 text-xs font-bold uppercase text-pine">
                <Sprout className="h-4 w-4" /> Farming Suggestions
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {(data.farmingTips || []).map((t: string, i: number) => <li key={i}>• {t}</li>)}
              </ul>
            </div>
          </div>

          {data.forecast?.length > 0 && (
            <div className="card">
              <h2 className="mb-4 font-display text-xl font-bold text-forest">5-Day Outlook</h2>
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-5">
                {data.forecast.map((f: any) => (
                  <div key={f.date} className="rounded-2xl bg-cream/70 p-3.5 text-center text-xs">
                    <div className="font-bold text-forest">{f.date}</div>
                    <div className="mt-1 text-slate-600">{f.condition}</div>
                    <div className="mt-2 text-base font-bold text-pine">{f.maxTemp}° / {f.minTemp}°C</div>
                    <div className="mt-1 text-slate-500">Rain: {f.rainChance}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
