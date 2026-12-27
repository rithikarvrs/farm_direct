import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Edit3, Check, X, Eye, EyeOff, Calendar, Phone } from 'lucide-react';
import { api, formatINR, getApiError, resolveImg } from '../lib/api';
import { Equipment, RentalBooking } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ImageUploader from '../components/ImageUploader';
import { EmptyState, Spinner, StatusBadge } from '../components/UI';

const CATEGORIES = [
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

export default function MyEquipmentPage({ embedded = false }: { embedded?: boolean }) {
  const { user, refreshNotifications, refreshUser } = useAuth();
  const { toast } = useToast();

  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [ownerBookings, setOwnerBookings] = useState<RentalBooking[]>([]);
  const [renterBookings, setRenterBookings] = useState<RentalBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const emptyForm = {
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
  };
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const [eqRes, bkRes] = await Promise.all([
        api.get('/equipment/mine/listings'),
        api.get('/equipment/bookings/mine'),
      ]);
      setEquipment(eqRes.data.equipment || []);
      setOwnerBookings(bkRes.data.asOwner || []);
      setRenterBookings(bkRes.data.asRenter || []);
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form, pricePerDay: Number(form.pricePerDay) };
      if (editingId) {
        await api.put(`/equipment/${editingId}`, payload);
        toast('Equipment details updated!');
      } else {
        await api.post('/equipment', payload);
        toast('Equipment listed for rent!');
      }
      setEditingId(null);
      setForm(emptyForm);
      setShowForm(false);
      await load();
      await refreshUser();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const toggleAvail = async (id: string) => {
    try {
      const { data } = await api.put(`/equipment/${id}/toggle-availability`);
      toast(data.equipment.available ? 'Marked Available' : 'Marked Unavailable');
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const deleteEq = async (id: string) => {
    if (!window.confirm('Remove this equipment listing?')) return;
    try {
      await api.delete(`/equipment/${id}`);
      toast('Equipment listing removed');
      load();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const updateBooking = async (bookingId: string, status: string) => {
    try {
      await api.put(`/equipment/bookings/${bookingId}/status`, { status });
      toast(`Booking marked ${status}`);
      await load();
      refreshNotifications();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className={embedded ? 'space-y-6' : 'mx-auto max-w-7xl px-4 py-8 space-y-6'}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={embedded ? 'font-display text-2xl font-bold text-forest' : 'font-display text-3xl font-bold text-forest sm:text-4xl'}>
            My Equipment & Booking Requests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your rental fleet, toggle availability, accept/reject incoming bookings, or rent from other owners.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/equipment" className="btn-outline text-xs">Browse Machines to Rent</Link>
          <button
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm);
              setShowForm((v) => !v);
            }}
            className="btn-primary text-xs"
          >
            <Plus className="h-4 w-4" /> Add Equipment
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={submitForm} className="card space-y-4 border-l-4 border-l-harvest">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-forest">
              {editingId ? 'Edit Equipment Details' : 'Add Equipment for Rent'}
            </h2>
            <button type="button" onClick={() => setShowForm(false)}><X className="h-5 w-5" /></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className="label">Equipment Name *</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div>
              <label className="label">Category *</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label">Rental Price (₹) *</label><input required type="number" min={1} className="input" value={form.pricePerDay} onChange={(e) => setForm({ ...form, pricePerDay: e.target.value })} /></div>
            <div>
              <label className="label">Price Unit *</label>
              <select className="input" value={form.priceUnit} onChange={(e) => setForm({ ...form, priceUnit: e.target.value as any })}>
                <option value="Daily">Daily</option><option value="Hourly">Hourly</option>
              </select>
            </div>
            <div><label className="label">Location *</label><input required className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            <div><label className="label">Owner Contact *</label><input required className="input" value={form.ownerContact} onChange={(e) => setForm({ ...form, ownerContact: e.target.value })} /></div>
          </div>
          <div><label className="label">Description</label><textarea rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <ImageUploader label="Equipment Photo" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} />
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">{editingId ? 'Save Changes' : 'Publish Equipment'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <Spinner />
      ) : (
        <>
          {/* Incoming Booking Requests */}
          <div className="card space-y-3">
            <h2 className="font-display text-xl font-bold text-forest">
              Incoming Booking Requests ({ownerBookings.length})
            </h2>
            {ownerBookings.length === 0 ? (
              <p className="text-xs text-slate-500">No rental requests received yet.</p>
            ) : (
              ownerBookings.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream/60 p-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-forest">{b.bookingCode}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <div className="font-semibold text-slate-800">{b.equipmentName}</div>
                    <div className="flex flex-wrap items-center gap-3 text-slate-600">
                      <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-pine" /> {b.startDate} → {b.endDate} ({b.priceUnit === 'Hourly' ? `${b.hours} hr` : `${b.days} day`})</span>
                      <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-pine" /> Renter: {b.renterName} ({b.renterPhone})</span>
                    </div>
                    <div className="text-slate-500">Total: <strong className="text-forest">{formatINR(b.totalCost)}</strong> {b.purpose && `· ${b.purpose}`}</div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {b.status === 'Pending' && (
                      <>
                        <button onClick={() => updateBooking(b.id, 'Confirmed')} className="btn-sage px-3.5 py-1.5 text-xs">
                          <Check className="h-3.5 w-3.5" /> Accept Booking
                        </button>
                        <button onClick={() => updateBooking(b.id, 'Rejected')} className="btn-danger px-3.5 py-1.5 text-xs">
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}
                    {b.status === 'Confirmed' && (
                      <button onClick={() => updateBooking(b.id, 'Completed')} className="btn-primary px-3.5 py-1.5 text-xs">
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Listed Equipment */}
          <div>
            <h2 className="mb-3 font-display text-xl font-bold text-forest">
              My Listed Equipment ({equipment.length})
            </h2>
            {equipment.length === 0 ? (
              <EmptyState
                title="No equipment listed yet"
                description="Click 'Add Equipment' to rent out tractors, tillers, sprayers, or water pumps."
                action={<button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="h-4 w-4" /> Add Equipment</button>}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {equipment.map((eq) => (
                  <div key={eq.id} className="card flex flex-col p-4">
                    <div className="relative">
                      <img src={resolveImg(eq.imageUrl)} alt={eq.name} className="h-40 w-full rounded-xl object-cover" />
                      <span className={`badge absolute left-2 top-2 ${eq.available ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
                        {eq.available ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                    <div className="mt-2 font-bold text-forest">{eq.name}</div>
                    <div className="text-xs text-slate-600">
                      {eq.category} · <strong>{formatINR(eq.pricePerDay)}/{eq.priceUnit === 'Hourly' ? 'hr' : 'day'}</strong>
                    </div>
                    <div className="text-xs text-slate-500">{eq.location} · {eq.condition}</div>
                    <div className="mt-3 flex gap-1.5">
                      <button
                        onClick={() => {
                          setEditingId(eq.id);
                          setForm({
                            name: eq.name,
                            category: eq.category,
                            description: eq.description || '',
                            imageUrl: eq.imageUrl || '',
                            pricePerDay: String(eq.pricePerDay),
                            priceUnit: eq.priceUnit || 'Daily',
                            available: eq.available,
                            location: eq.location,
                            condition: eq.condition,
                            rentalTerms: eq.rentalTerms || '',
                            ownerContact: eq.ownerContact || eq.ownerPhone || '',
                          });
                          setShowForm(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="btn-outline flex-1 py-1.5 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button onClick={() => toggleAvail(eq.id)} className="btn-outline px-2.5 py-1.5 text-xs" title="Toggle Availability">
                        {eq.available ? <EyeOff className="h-3.5 w-3.5 text-amber-700" /> : <Eye className="h-3.5 w-3.5 text-emerald-700" />}
                      </button>
                      <button onClick={() => deleteEq(eq.id)} className="btn-danger px-2.5 py-1.5 text-xs">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rental History (machines this same user rented from others) */}
          <div className="card space-y-2.5">
            <h2 className="font-display text-xl font-bold text-forest">
              Machines I Rented ({renterBookings.length})
            </h2>
            {renterBookings.length === 0 ? (
              <p className="text-xs text-slate-500">You haven’t rented any machines yet. <Link to="/equipment" className="text-pine underline">Browse equipment</Link></p>
            ) : (
              renterBookings.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <strong className="text-forest">{b.bookingCode}</strong> · {b.equipmentName} (Owner: {b.ownerName}) · {b.startDate} → {b.endDate} · <strong>{formatINR(b.totalCost)}</strong>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
