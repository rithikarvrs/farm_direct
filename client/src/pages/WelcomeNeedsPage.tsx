import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Store,
  Tractor,
  PlusCircle,
  Compass,
  CheckCircle2,
  ArrowRight,
  Sprout,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiError } from '../lib/api';
import { UserNeed } from '../types';

const NEEDS: Array<{
  id: UserNeed;
  title: string;
  desc: string;
  route: string;
  icon: any;
  color: string;
}> = [
  {
    id: 'buy_products',
    title: 'Buy Agricultural Products',
    desc: 'Search mangoes, vegetables, rice, dairy & fertilizers directly from sellers.',
    route: '/marketplace',
    icon: ShoppingBag,
    color: 'bg-emerald-100 text-forest',
  },
  {
    id: 'sell_products',
    title: 'Sell Agricultural Products',
    desc: 'Add your produce, manage stock, and receive customer orders in My Sales.',
    route: '/marketplace?mode=sell',
    icon: Store,
    color: 'bg-amber-100 text-amber-800',
  },
  {
    id: 'rent_equipment',
    title: 'Rent Agricultural Equipment',
    desc: 'Browse tractors, power tillers, sprayers & pumps by hourly or daily rate.',
    route: '/equipment',
    icon: Tractor,
    color: 'bg-sky-100 text-sky-900',
  },
  {
    id: 'list_equipment',
    title: 'List Equipment for Rent',
    desc: 'Publish your machines, manage availability, and accept booking requests.',
    route: '/my-equipment',
    icon: PlusCircle,
    color: 'bg-purple-100 text-purple-900',
  },
  {
    id: 'explore_services',
    title: 'Explore Farming Services',
    desc: 'Weather alerts, mandi prices, AI leaf check, seed exchange, gardens & schemes.',
    route: '/dashboard',
    icon: Compass,
    color: 'bg-mint text-forest',
  },
];

export default function WelcomeNeedsPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [selected, setSelected] = useState<UserNeed[]>(
    user?.selectedNeeds?.length ? user.selectedNeeds : ['buy_products']
  );
  const [saving, setSaving] = useState(false);

  const toggle = (id: UserNeed) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleContinue = async () => {
    if (selected.length === 0) {
      toast('Please select at least one option to continue.', 'info');
      return;
    }
    setSaving(true);
    try {
      await api.put('/auth/preferences', { selectedNeeds: selected });
      await refreshUser();
      toast('Preferences saved! You can change these anytime in Dashboard → Settings.');

      if (selected.length === 1) {
        const match = NEEDS.find((n) => n.id === selected[0]);
        navigate(match ? match.route : '/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-forest text-sage shadow-soft">
          <Sprout className="h-8 w-8" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-pine">
          Hello, {user?.name || 'Farmer'} · One Platform. Every Farming Need.
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-forest sm:text-5xl">
          Welcome to UzhavanHub! What do you need today?
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600">
          Select one or <strong>multiple options</strong> below. You can switch between buying, selling, renting, and listing equipment anytime using the same account.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {NEEDS.map((card) => {
          const active = selected.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => toggle(card.id)}
              className={`group relative flex flex-col items-start rounded-3xl border-2 p-6 text-left transition ${
                active
                  ? 'border-forest bg-mint/45 shadow-card'
                  : 'border-forest/10 bg-white hover:-translate-y-0.5 hover:border-sage hover:shadow-soft'
              }`}
            >
              {active && (
                <CheckCircle2 className="absolute right-4 top-4 h-6 w-6 text-forest" />
              )}
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${card.color}`}>
                <card.icon className="h-6 w-6" />
              </div>
              <h2 className="font-display text-xl font-bold text-forest">{card.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{card.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          onClick={handleContinue}
          disabled={saving}
          className="btn-primary px-10 py-3.5 text-base"
        >
          {saving ? 'Saving…' : `Continue (${selected.length} selected)`}{' '}
          <ArrowRight className="h-5 w-5" />
        </button>
        <button
          onClick={() => navigate('/dashboard')}
          className="btn-outline px-6 py-3.5 text-sm"
        >
          Go to My Dashboard
        </button>
      </div>
    </div>
  );
}
