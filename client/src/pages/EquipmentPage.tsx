import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Calendar, Phone, Star, X, ShieldCheck, Plus, Tractor, Wrench } from 'lucide-react';
import { api, formatINR, getApiError, resolveImg } from '../lib/api';
import { Equipment } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ImageUploader from '../components/ImageUploader';
import { EmptyState, Spinner } from '../components/UI';

const CATEGORIES = [
  'All',
  'Tractor',
  'Power Tiller',
  'Sprayer',
  'Harvester',
  'Water Pump',
  'Cultivator',
  'Seed Drill',
  'Plough',
  'Agricultural Vehicles',
  'Other Agricultural Equipment',
];

function diffDays(start: string, end: string) {
  if (!start || !end || end < start) return 0;
  return Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1;
}

export default function EquipmentPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshNotifications, refreshUser } = useAuth();
  const { toast } = useToast();

  const [mode, setMode] = useState<'rent' | 'list'>(params.get('mode') === 'list' ? 'list' : 'rent');
  const [list, setList] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('q') || '');
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Booking modal
  const [selected, setSelected] = useState<Equipment | null>(null);
  const [bookedDates, setBookedDates] = useState<Array<{ startDate: string; endDate: string }>>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [hours, setHours] = useState(4);
  const [purpose, setPurpose] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [submitting, setSubmitting] = useState(false);

  // Add equipment form
  const [eForm, setEForm] = useState({
    name: '',
    category: 'Tractor',
    description: '',
    imageUrl: '',
    pricePerDay: '',
    priceUnit: 'Daily' as 'Daily' | 'Hourly',
    available: true,
    location: user?.equipmentLocation || user?.location || '',
    condition: 'Good',
    rentalTerms: '',
    ownerContact: user?.ownerContact || user?.phone || '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/equipment', {
        params: {
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          location: location.trim() || undefined,
          maxPrice: maxPrice || undefined,
        },
      });
      setList(data.equipment || []);
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [category]);

  const openBooking = async (eq: Equipment) => {
    if (!user) {
      toast('Please log in to book equipment.', 'info');
      navigate('/login');
      return;
    }
    if (eq.ownerId === user.id) {
      toast('This is your own listing. Manage bookings in My Equipment.', 'info');
      navigate('/my-equipment');
      return;
    }
    setSelected(eq);
    setPhone(user?.phone || '');
    try {
      const { data } = await api.get(`/equipment/${eq.id}`);
      setBookedDates(data.bookedDates || []);
    } catch {
      setBookedDates([]);
    }
  };

  const days = diffDays(startDate, endDate);
  const isHourly = selected?.priceUnit === 'Hourly';
  const totalCost = selected ? (isHourly ? hours * selected.pricePerDay : days * selected.pricePerDay) : 0;

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || days <= 0) {
      toast('Select valid start and end dates.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/equipment/${selected.id}/book`, {
        startDate,
        endDate,
        hours: isHourly ? hours : undefined,
        purpose,
        renterPhone: phone,
      });
      toast('Rental booking request sent to owner!');
      setSelected(null);
      setStartDate('');
      setEndDate('');
      setPurpose('');
      refreshNotifications();
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const submitListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await api.post('/equipment', {
        ...eForm,
        pricePerDay: Number(eForm.pricePerDay),
      });
      toast('Equipment published! View requests in My Equipment.');
      await refreshUser();
      navigate('/my-equipment');
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest sm:text-4xl">Agricultural Equipment Rental</h1>
          <p className="mt-1 text-sm text-slate-600">
            Rent machines from others OR list your own equipment for rent using the exact same account.
          </p>
        </div>

        <div className="flex gap-2 rounded-full border border-forest/15 bg-white p-1 shadow-soft">
          <button
            onClick={() => setMode('rent')}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold ${
              mode === 'rent' ? 'bg-forest text-white' : 'text-forest hover:bg-mint/40'
            }`}
          >
            <Tractor className="h-3.5 w-3.5" /> Rent Equipment
          </button>
          <button
            onClick={() => setMode('list')}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold ${
              mode === 'list' ? 'bg-forest text-white' : 'text-forest hover:bg-mint/40'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" /> Add Equipment
          </button>
        </div>
      </div>

      {mode === 'list' ? (
        <form onSubmit={submitListing} className="card mx-auto max-w-3xl space-y-4">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-forest">
            <Plus className="h-5 w-5 text-pine" /> List Equipment for Rent
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Equipment Name *</label><input required className="input" placeholder="e.g. John Deere 5050D Tractor" value={eForm.name} onChange={(e) => setEForm({ ...eForm, name: e.target.value })} /></div>
            <div>
              <label className="label">Equipment Category *</label>
              <select className="input" value={eForm.category} onChange={(e) => setEForm({ ...eForm, category: e.target.value })}>
                {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label">Rental Price (₹) *</label><input required type="number" min={1} className="input" placeholder="e.g. 1800" value={eForm.pricePerDay} onChange={(e) => setEForm({ ...eForm, pricePerDay: e.target.value })} /></div>
            <div>
              <label className="label">Price Unit *</label>
              <select className="input" value={eForm.priceUnit} onChange={(e) => setEForm({ ...eForm, priceUnit: e.target.value as any })}>
                <option value="Daily">Daily</option>
                <option value="Hourly">Hourly</option>
              </select>
            </div>
            <div><label className="label">Location *</label><input required className="input" placeholder="e.g. Erode, Tamil Nadu" value={eForm.location} onChange={(e) => setEForm({ ...eForm, location: e.target.value })} /></div>
            <div><label className="label">Owner Contact Details *</label><input required className="input" placeholder="Phone / WhatsApp" value={eForm.ownerContact} onChange={(e) => setEForm({ ...eForm, ownerContact: e.target.value })} /></div>
            <div>
              <label className="label">Condition</label>
              <select className="input" value={eForm.condition} onChange={(e) => setEForm({ ...eForm, condition: e.target.value })}>
                <option>Excellent</option><option>Very Good</option><option>Good</option><option>Fair</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-forest">
                <input type="checkbox" checked={eForm.available} onChange={(e) => setEForm({ ...eForm, available: e.target.checked })} />
                Currently Available for Rent
              </label>
            </div>
          </div>
          <div><label className="label">Description</label><textarea rows={2} className="input" placeholder="Engine power, attachments, maintenance history..." value={eForm.description} onChange={(e) => setEForm({ ...eForm, description: e.target.value })} /></div>
          <div><label className="label">Rental Terms (Optional)</label><input className="input" placeholder="Fuel excluded, return before 6 PM..." value={eForm.rentalTerms} onChange={(e) => setEForm({ ...eForm, rentalTerms: e.target.value })} /></div>
          <ImageUploader label="Equipment Image" value={eForm.imageUrl} onChange={(url) => setEForm({ ...eForm, imageUrl: url })} />
          <div className="flex gap-2">
            <button type="submit" className="btn-primary px-6 py-2.5">Publish Equipment</button>
            <button type="button" onClick={() => navigate('/my-equipment')} className="btn-outline">Go to My Equipment</button>
          </div>
        </form>
      ) : (
        <>
          <div className="card mb-6 space-y-4">
            <div className="grid gap-3 md:grid-cols-4">
              <div className="relative md:col-span-2">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input className="input pl-9" placeholder="Search Tractor, Power Tiller, Sprayer..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
              </div>
              <input className="input" placeholder="Location (e.g. Erode)" value={location} onChange={(e) => setLocation(e.target.value)} />
              <div className="flex gap-2">
                <input type="number" className="input" placeholder="Max ₹" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
                <button onClick={load} className="btn-primary shrink-0 px-4">Filter</button>
              </div>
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
            <Spinner text="Loading equipment fleet…" />
          ) : list.length === 0 ? (
            <EmptyState title="No equipment found" description="Try another category or list your own equipment!" />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((eq) => {
                const isMine = user && eq.ownerId === user.id;
                return (
                  <div key={eq.id} className="card flex flex-col overflow-hidden p-0">
                    <div className="relative h-48 bg-mint/40">
                      <img src={resolveImg(eq.imageUrl)} alt={eq.name} className="h-full w-full object-cover" />
                      <span className={`badge absolute left-3 top-3 ${eq.available ? 'bg-forest text-mint' : 'bg-rose-600 text-white'}`}>
                        {eq.available ? 'Available' : 'Unavailable'}
                      </span>
                      <span className="badge absolute right-3 top-3 bg-white/95 text-forest">{eq.condition}</span>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-pine">{eq.category}</span>
                        <span className="flex items-center gap-0.5 text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {eq.ratingAvg || 'New'}
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-lg font-bold text-forest">{eq.name}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">{eq.description}</p>
                      <div className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" /> {eq.location} · Owner: {eq.ownerName}
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-4">
                        <div className="text-xl font-bold text-forest">
                          {formatINR(eq.pricePerDay)}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            / {eq.priceUnit === 'Hourly' ? 'hour' : 'day'}
                          </span>
                        </div>
                        <button
                          disabled={!eq.available && !isMine}
                          onClick={() => openBooking(eq)}
                          className={`px-4 py-2 text-xs ${isMine ? 'btn-outline' : 'btn-primary'}`}
                        >
                          <Calendar className="h-3.5 w-3.5" /> {isMine ? 'Manage' : 'Book Now'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Booking Modal */}
      {selected && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={() => setSelected(null)}>
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-card" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <span className="badge bg-mint text-forest">{selected.category}</span>
                <h2 className="mt-1 font-display text-2xl font-bold text-forest">{selected.name}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-full p-2 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>

            <div className="mt-3 space-y-1 rounded-2xl bg-cream/70 p-3 text-xs text-slate-700">
              <div className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-pine" /> <strong>Condition:</strong> {selected.condition}</div>
              <div className="flex items-center gap-1.5"><Phone className="h-4 w-4 text-pine" /> <strong>Owner:</strong> {selected.ownerName} ({selected.ownerContact || selected.ownerPhone || 'Contact via dashboard'})</div>
              {selected.rentalTerms && <div><strong>Rental Terms:</strong> {selected.rentalTerms}</div>}
            </div>

            {bookedDates.length > 0 && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <strong>Confirmed Dates (Double Booking Blocked):</strong>
                <ul className="mt-1 list-disc pl-4">
                  {bookedDates.map((b, i) => <li key={i}>{b.startDate} to {b.endDate}</li>)}
                </ul>
              </div>
            )}

            <form onSubmit={submitBooking} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Start Date</label><input required type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
                <div><label className="label">End Date</label><input required type="date" min={startDate} className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
              </div>
              {isHourly && (
                <div><label className="label">Total Hours Needed</label><input required type="number" min={1} max={240} className="input" value={hours} onChange={(e) => setHours(Number(e.target.value))} /></div>
              )}
              <div><label className="label">Contact Phone</label><input required className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              <div><label className="label">Purpose / Field Size</label><input className="input" placeholder="e.g. Ploughing 3 acres" value={purpose} onChange={(e) => setPurpose(e.target.value)} /></div>

              {days > 0 && (
                <div className="flex items-center justify-between rounded-2xl bg-mint/50 p-4">
                  <div className="text-sm text-forest">
                    {isHourly ? (
                      <><strong>{hours} hr{hours > 1 ? 's' : ''}</strong> × {formatINR(selected.pricePerDay)}/hr</>
                    ) : (
                      <><strong>{days} day{days > 1 ? 's' : ''}</strong> × {formatINR(selected.pricePerDay)}/day</>
                    )}
                  </div>
                  <div className="text-xl font-bold text-forest">{formatINR(totalCost)}</div>
                </div>
              )}

              <button disabled={submitting} type="submit" className="btn-accent w-full py-3">
                {submitting ? 'Sending Request…' : 'Send Booking Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
