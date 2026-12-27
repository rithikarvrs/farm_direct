import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sprout, ShoppingBag, Tractor, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiError } from '../lib/api';
import ImageUploader from '../components/ImageUploader';
import { UserRole } from '../types';

const ROLE_CARDS: Array<{ id: UserRole; title: string; desc: string; icon: any }> = [
  { id: 'farmer', title: 'Farmer', desc: 'Sell harvests directly from your farm & buy fertilizers/inputs.', icon: Sprout },
  { id: 'customer', title: 'Customer', desc: 'Browse and buy fresh agricultural produce directly from growers.', icon: ShoppingBag },
  { id: 'equipment_owner', title: 'Equipment Owner', desc: 'List tractors, tillers, or pumps for rent & also rent others’ machines.', icon: Tractor },
];

export default function ProfileSetupPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const initialRoles: UserRole[] =
    user?.roles && user.roles.length > 0
      ? user.roles.filter((r) => ['farmer', 'customer', 'equipment_owner'].includes(r))
      : ['customer'];

  const [roles, setRoles] = useState<UserRole[]>(initialRoles.length ? initialRoles : ['customer']);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    addressText: user?.addressText || user?.address?.street || '',
    district: user?.district || user?.address?.district || user?.address?.city || '',
    state: user?.state || user?.address?.state || 'Tamil Nadu',
    avatarUrl: user?.avatarUrl || '',
    // Farmer fields
    farmName: user?.farmName || '',
    farmLocation: user?.farmLocation || '',
    farmType: user?.farmType || 'Organic / Natural',
    mainCrops: user?.mainCrops || '',
    farmDescription: user?.farmDescription || '',
    // Equipment owner fields
    ownerName: user?.ownerName || user?.name || '',
    businessName: user?.businessName || '',
    equipmentLocation: user?.equipmentLocation || '',
    ownerContact: user?.ownerContact || user?.phone || '',
  });
  const [saving, setSaving] = useState(false);

  const toggleRole = (role: UserRole) => {
    setRoles((prev) => {
      if (prev.includes(role)) {
        if (prev.length === 1) {
          toast('Please keep at least one role selected.', 'info');
          return prev;
        }
        return prev.filter((r) => r !== role);
      }
      return [...prev, role];
    });
  };

  const hasFarmer = roles.includes('farmer');
  const hasOwner = roles.includes('equipment_owner');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const locationStr = [form.district, form.state].filter(Boolean).join(', ');
      await api.put('/auth/profile', {
        ...form,
        location: locationStr || user?.location || '',
        roles,
        profileCompleted: true,
      });
      await refreshUser();
      toast('Profile saved! Choose what you need today.');
      navigate('/welcome');
    } catch (err) {
      toast(getApiError(err, 'Failed to save profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 text-center">
        <span className="badge bg-mint text-forest">Step 2 of 3 · Multi-Role Profile</span>
        <h1 className="mt-2 font-display text-3xl font-bold text-forest sm:text-4xl">
          Complete Your UzhavanHub Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Select <strong>one or multiple roles</strong> — a farmer can also buy products, and an equipment owner can rent or sell anytime using this single account.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Multi-role selection */}
        <div className="card">
          <h2 className="mb-3 font-display text-xl font-bold text-forest">
            Choose Your Roles (Select all that apply)
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            {ROLE_CARDS.map((r) => {
              const active = roles.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => toggleRole(r.id)}
                  className={`relative rounded-2xl border p-4 text-left transition ${
                    active
                      ? 'border-forest bg-mint/50 ring-2 ring-forest/20'
                      : 'border-slate-200 bg-white hover:border-sage'
                  }`}
                >
                  {active && <CheckCircle2 className="absolute right-3 top-3 h-5 w-5 text-forest" />}
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-white">
                    <r.icon className="h-5 w-5" />
                  </div>
                  <div className="font-bold text-forest">{r.title}</div>
                  <p className="mt-1 text-xs text-slate-600">{r.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Common details */}
        <div className="card space-y-4">
          <h2 className="font-display text-xl font-bold text-forest">Personal Details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full Name *</label>
              <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Email Address (Read-only)</label>
              <input disabled className="input bg-slate-100 text-slate-500" value={user?.email || ''} />
            </div>
            <div>
              <label className="label">Phone Number *</label>
              <input required className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label">Address *</label>
              <input required className="input" placeholder="House / Street / Village" value={form.addressText} onChange={(e) => setForm({ ...form, addressText: e.target.value })} />
            </div>
            <div>
              <label className="label">District *</label>
              <input required className="input" placeholder="e.g. Coimbatore" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
            </div>
            <div>
              <label className="label">State *</label>
              <input required className="input" placeholder="e.g. Tamil Nadu" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
          </div>
          <ImageUploader label="Profile Photo" value={form.avatarUrl} onChange={(url) => setForm({ ...form, avatarUrl: url })} />
        </div>

        {/* Farmer additional details */}
        {hasFarmer && (
          <div className="card space-y-4 border-l-4 border-l-sage">
            <h2 className="font-display text-xl font-bold text-forest">Farmer Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Farm Name *</label>
                <input required={hasFarmer} className="input" placeholder="e.g. Green Valley Mango Orchard" value={form.farmName} onChange={(e) => setForm({ ...form, farmName: e.target.value })} />
              </div>
              <div>
                <label className="label">Farm Location *</label>
                <input required={hasFarmer} className="input" placeholder="e.g. Pollachi, Coimbatore" value={form.farmLocation} onChange={(e) => setForm({ ...form, farmLocation: e.target.value })} />
              </div>
              <div>
                <label className="label">Farm Type</label>
                <select className="input" value={form.farmType} onChange={(e) => setForm({ ...form, farmType: e.target.value })}>
                  <option>Organic / Natural</option>
                  <option>Conventional</option>
                  <option>Mixed Farming</option>
                  <option>Orchard / Plantation</option>
                  <option>Dairy & Allied</option>
                  <option>Terrace / Urban Farm</option>
                </select>
              </div>
              <div>
                <label className="label">Main Crops</label>
                <input className="input" placeholder="e.g. Mangoes, Tomatoes, Coconut, Rice" value={form.mainCrops} onChange={(e) => setForm({ ...form, mainCrops: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Farm Description</label>
              <textarea rows={2} className="input" placeholder="Share your farming practices, harvest schedule, or certifications..." value={form.farmDescription} onChange={(e) => setForm({ ...form, farmDescription: e.target.value })} />
            </div>
          </div>
        )}

        {/* Equipment owner additional details */}
        {hasOwner && (
          <div className="card space-y-4 border-l-4 border-l-harvest">
            <h2 className="font-display text-xl font-bold text-forest">Equipment Owner Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Owner Name *</label>
                <input required={hasOwner} className="input" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
              </div>
              <div>
                <label className="label">Business Name (Optional)</label>
                <input className="input" placeholder="e.g. Senthil Agri Rentals" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
              </div>
              <div>
                <label className="label">Equipment Location *</label>
                <input required={hasOwner} className="input" placeholder="e.g. Erode, Tamil Nadu" value={form.equipmentLocation} onChange={(e) => setForm({ ...form, equipmentLocation: e.target.value })} />
              </div>
              <div>
                <label className="label">Contact Details *</label>
                <input required={hasOwner} className="input" placeholder="Phone / WhatsApp for bookings" value={form.ownerContact} onChange={(e) => setForm({ ...form, ownerContact: e.target.value })} />
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => navigate('/welcome')} className="btn-outline">
            Skip for Now
          </button>
          <button disabled={saving} type="submit" className="btn-primary px-8 py-3">
            {saving ? 'Saving Profile…' : 'Save & Continue'} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
