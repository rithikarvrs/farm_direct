import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Plus, Trash2, CheckSquare, Square, Droplets } from 'lucide-react';
import { api, getApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState } from '../components/UI';

export default function CropCalendarPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [plans, setPlans] = useState<any[]>([]);
  const [form, setForm] = useState({
    cropName: '',
    fieldName: '',
    plantingDate: '2026-12-25',
    harvestDate: '2027-03-15',
    wateringIntervalDays: 3,
    fertilizerSchedule: '',
  });
  const [taskInputs, setTaskInputs] = useState<Record<string, { title: string; dueDate: string }>>({});

  const load = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/smart/crop-plans');
      setPlans(data.plans || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <EmptyState
          title="Sign in to access your Crop Calendar"
          description="Plan multiple crop seasons, watering intervals, fertilizer reminders, and task checklists."
          action={<Link to="/login" className="btn-primary">Sign In</Link>}
        />
      </div>
    );
  }

  const createPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/smart/crop-plans', form);
      toast('Crop plan added!');
      setForm({ cropName: '', fieldName: '', plantingDate: '2026-12-25', harvestDate: '2027-03-15', wateringIntervalDays: 3, fertilizerSchedule: '' });
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const toggleTask = async (planId: string, taskId: string) => {
    await api.put(`/smart/crop-plans/${planId}/tasks/${taskId}`);
    load();
  };

  const addTask = async (e: React.FormEvent, planId: string) => {
    e.preventDefault();
    const inp = taskInputs[planId];
    if (!inp?.title) return;
    await api.post(`/smart/crop-plans/${planId}/tasks`, {
      title: inp.title,
      dueDate: inp.dueDate || new Date().toISOString().slice(0, 10),
    });
    setTaskInputs((prev) => ({ ...prev, [planId]: { title: '', dueDate: '' } }));
    load();
  };

  const deletePlan = async (id: string) => {
    await api.delete(`/smart/crop-plans/${id}`);
    toast('Crop plan removed');
    load();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-2 font-display text-3xl font-bold text-forest sm:text-4xl">Crop Calendar & Farming Planner</h1>
      <p className="mb-6 text-sm text-slate-600">Manage multiple crop cycles, watering intervals, fertilizer schedules, and tasks.</p>

      <form onSubmit={createPlan} className="card mb-8 space-y-4">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-forest">
          <Plus className="h-5 w-5 text-pine" /> Add New Crop Plan
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div><label className="label">Crop Name</label><input required className="input" placeholder="e.g. Okra / Paddy" value={form.cropName} onChange={(e) => setForm({ ...form, cropName: e.target.value })} /></div>
          <div><label className="label">Field / Plot Name</label><input className="input" placeholder="e.g. East Plot (1 Acre)" value={form.fieldName} onChange={(e) => setForm({ ...form, fieldName: e.target.value })} /></div>
          <div><label className="label">Watering Interval (Days)</label><input type="number" min={1} max={30} className="input" value={form.wateringIntervalDays} onChange={(e) => setForm({ ...form, wateringIntervalDays: Number(e.target.value) })} /></div>
          <div><label className="label">Planting Date</label><input required type="date" className="input" value={form.plantingDate} onChange={(e) => setForm({ ...form, plantingDate: e.target.value })} /></div>
          <div><label className="label">Expected Harvest Date</label><input required type="date" className="input" value={form.harvestDate} onChange={(e) => setForm({ ...form, harvestDate: e.target.value })} /></div>
          <div><label className="label">Fertilizer Reminder</label><input className="input" placeholder="e.g. Day 20 compost tea" value={form.fertilizerSchedule} onChange={(e) => setForm({ ...form, fertilizerSchedule: e.target.value })} /></div>
        </div>
        <button type="submit" className="btn-primary">Save Crop Plan</button>
      </form>

      {plans.length === 0 ? (
        <EmptyState title="No crop plans yet" description="Add your first crop above to auto-generate a starter checklist." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {plans.map((p) => {
            const doneCount = (p.tasks || []).filter((t: any) => t.done).length;
            const total = (p.tasks || []).length;
            const pct = total ? Math.round((doneCount / total) * 100) : 0;
            const inp = taskInputs[p.id] || { title: '', dueDate: '' };
            return (
              <div key={p.id} className="card space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase text-pine">{p.fieldName}</div>
                    <h3 className="font-display text-2xl font-bold text-forest">{p.cropName}</h3>
                  </div>
                  <button onClick={() => deletePlan(p.id)} aria-label="Delete plan" className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                  <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-pine" /> Plant: <strong>{p.plantingDate}</strong></span>
                  <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-harvest" /> Harvest: <strong>{p.harvestDate}</strong></span>
                  <span className="flex items-center gap-1"><Droplets className="h-3.5 w-3.5 text-sky-600" /> Every {p.wateringIntervalDays} days</span>
                </div>
                {p.fertilizerSchedule && (
                  <div className="rounded-xl bg-cream/70 p-2.5 text-xs text-forest"><strong>Fertilizer Plan:</strong> {p.fertilizerSchedule}</div>
                )}

                <div>
                  <div className="mb-1 flex justify-between text-xs font-semibold text-forest">
                    <span>Task Checklist</span>
                    <span>{doneCount}/{total} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200">
                    <div className="h-2 rounded-full bg-sage transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {(p.tasks || []).map((t: any) => (
                      <button
                        key={t.id}
                        onClick={() => toggleTask(p.id, t.id)}
                        className="flex w-full items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-left text-xs hover:bg-mint/30"
                      >
                        {t.done ? <CheckSquare className="h-4 w-4 text-sage" /> : <Square className="h-4 w-4 text-slate-400" />}
                        <span className={`flex-1 ${t.done ? 'line-through text-slate-400' : 'text-slate-800'}`}>{t.title}</span>
                        <span className="text-[11px] text-slate-400">{t.dueDate}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={(e) => addTask(e, p.id)} className="flex gap-2">
                  <input className="input flex-1 py-1.5 text-xs" placeholder="Add reminder task..." value={inp.title} onChange={(e) => setTaskInputs((prev) => ({ ...prev, [p.id]: { ...inp, title: e.target.value } }))} />
                  <input type="date" className="input w-36 py-1.5 text-xs" value={inp.dueDate} onChange={(e) => setTaskInputs((prev) => ({ ...prev, [p.id]: { ...inp, dueDate: e.target.value } }))} />
                  <button type="submit" className="btn-outline px-3 py-1.5 text-xs">Add</button>
                </form>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
