import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShoppingBag,
  Tractor,
  Trees,
  Repeat,
  Leaf,
  CloudSun,
  LineChart,
  Users,
  ShieldCheck,
  Sprout,
  MapPin,
  Star,
} from 'lucide-react';
import { api, formatINR, resolveImg } from '../lib/api';
import { CommunityGarden, Equipment, Product } from '../types';

const SERVICES = [
  { icon: ShoppingBag, title: 'Direct Marketplace', desc: 'Buy fresh produce directly from farmers with zero middlemen.', to: '/marketplace' },
  { icon: Tractor, title: 'Equipment Rental', desc: 'Book tractors, tillers, sprayers & tools by day with conflict checks.', to: '/equipment' },
  { icon: Trees, title: 'Community Gardens', desc: 'Join terrace & neighborhood farming hubs near your city.', to: '/community-garden' },
  { icon: Repeat, title: 'Seed Exchange', desc: 'Swap heirloom, organic & traditional seeds with local growers.', to: '/seed-exchange' },
  { icon: Leaf, title: 'AI Crop Detection', desc: 'Upload leaf photos for guided health analysis (Gemini or Demo Mode).', to: '/disease-detection' },
  { icon: CloudSun, title: 'Weather & Alerts', desc: 'Actionable location forecasts and rain/heat farming tips.', to: '/weather' },
  { icon: LineChart, title: 'Market Prices', desc: 'Compare mandi rates with clear source & update timestamps.', to: '/market-prices' },
  { icon: Users, title: 'Farmer Community', desc: 'Ask questions, share organic tips & learn from fellow growers.', to: '/forum' },
];

export default function LandingPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [gardens, setGardens] = useState<CommunityGarden[]>([]);

  useEffect(() => {
    api.get('/products').then((r) => setProducts((r.data.products || []).slice(0, 4))).catch(() => {});
    api.get('/equipment').then((r) => setEquipment((r.data.equipment || []).slice(0, 3))).catch(() => {});
    api.get('/gardens').then((r) => setGardens((r.data.gardens || []).slice(0, 3))).catch(() => {});
  }, []);

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-forest text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1600&q=80)' }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-sage/40 bg-sage/20 px-4 py-1 text-xs font-semibold tracking-wide text-mint">
              <Sprout className="h-3.5 w-3.5" /> Evolved from FarmDirect · Full-Stack Ecosystem
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              Uzhavan<span className="text-harvest">Hub</span>
            </h1>
            <p className="mt-2 font-display text-xl text-sprout sm:text-2xl">
              One Platform. Every Farming Need.
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85">
              Connecting farmers, customers, equipment owners, community gardeners, and seed savers in a transparent, modern agricultural ecosystem built for fair prices and smarter harvests.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/marketplace" className="btn-sage px-6 py-3 text-base">
                Explore Marketplace <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="btn-accent px-6 py-3 text-base">
                Join UzhavanHub
              </Link>
            </div>
            <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6 text-center">
              <div>
                <div className="font-display text-2xl font-bold text-harvest">19</div>
                <div className="text-xs text-mint/80">Integrated Modules</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-harvest">5</div>
                <div className="text-xs text-mint/80">User Role Portals</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-harvest">0%</div>
                <div className="text-xs text-mint/80">Middleman Margin</div>
              </div>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="relative rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <img
                src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=900&q=80"
                alt="Green farmland and agricultural tractor"
                className="h-[380px] w-full rounded-2xl object-cover"
              />
              <div className="absolute bottom-8 left-8 right-8 rounded-2xl bg-white/95 p-4 text-slate-900 shadow-card">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase text-pine">Farm-to-Table Transparency</div>
                    <div className="font-display text-lg font-bold text-forest">Direct Farmer Sales & Smart Tools</div>
                  </div>
                  <ShieldCheck className="h-9 w-9 text-sage" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-pine">About UzhavanHub</span>
            <h2 className="mt-2 font-display text-3xl font-bold text-forest sm:text-4xl">
              From a Simple FarmDirect Marketplace to a Complete Agri Ecosystem
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Started as the FarmDirect project to help farmers sell produce directly to buyers, UzhavanHub preserves that core farm-to-table flow while upgrading security, inventory tracking, and expanding into machinery rentals, heirloom seed exchange, urban terrace gardening, weather intelligence, and community knowledge sharing.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/about" className="btn-outline">Read Our Story & FAQ</Link>
              <Link to="/schemes" className="btn-primary">Official Govt. Schemes</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <img
              src="https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=500&q=80"
              alt="Fresh country tomatoes"
              className="h-48 w-full rounded-2xl object-cover shadow-soft"
            />
            <img
              src="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=500&q=80"
              alt="Seeds and seedlings"
              className="mt-6 h-48 w-full rounded-2xl object-cover shadow-soft"
            />
          </div>
        </div>
      </section>

      {/* SERVICES GRID */}
      <section className="bg-sand/60 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-10 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-pine">Core Services</span>
            <h2 className="mt-2 font-display text-3xl font-bold text-forest">Everything Agriculture Needs in One Place</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => (
              <Link
                key={s.title}
                to={s.to}
                className="card group transition hover:-translate-y-1 hover:border-sage"
              >
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-forest transition group-hover:bg-forest group-hover:text-white">
                  <s.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-forest">{s.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{s.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* MARKETPLACE PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-pine">Fresh From Farms</span>
            <h2 className="font-display text-3xl font-bold text-forest">Marketplace Preview</h2>
          </div>
          <Link to="/marketplace" className="btn-outline">View All Products →</Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <Link key={p.id} to="/marketplace" className="card group overflow-hidden p-0 transition hover:-translate-y-1">
              <div className="relative h-44 overflow-hidden bg-mint/40">
                <img
                  src={resolveImg(p.imageUrl)}
                  alt={p.name}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                {p.isOrganic && (
                  <span className="badge absolute left-3 top-3 bg-forest/90 text-mint">Organic</span>
                )}
              </div>
              <div className="p-4">
                <div className="text-xs font-semibold text-pine">{p.category}</div>
                <div className="mt-0.5 line-clamp-1 font-semibold text-slate-900">{p.name}</div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-bold text-forest">
                    {formatINR(p.price)} <span className="text-xs font-normal text-slate-500">/ {p.unit}</span>
                  </span>
                  <span className="flex items-center gap-0.5 text-xs text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {p.ratingAvg || 'New'}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3 w-3" /> {p.location}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* EQUIPMENT & GARDEN PREVIEW */}
      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 lg:grid-cols-2">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-forest">Equipment Rentals</h2>
              <Link to="/equipment" className="text-sm font-semibold text-pine hover:underline">Browse all →</Link>
            </div>
            <div className="space-y-3">
              {equipment.map((eq) => (
                <Link key={eq.id} to="/equipment" className="flex items-center gap-4 rounded-2xl border border-forest/10 bg-cream/60 p-3 transition hover:border-sage">
                  <img src={resolveImg(eq.imageUrl)} alt={eq.name} className="h-20 w-24 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-forest">{eq.name}</div>
                    <div className="text-xs text-slate-500">{eq.category} · {eq.location}</div>
                    <div className="mt-1 text-sm font-bold text-pine">{formatINR(eq.pricePerDay)} / day</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-forest">Community Gardens</h2>
              <Link to="/community-garden" className="text-sm font-semibold text-pine hover:underline">Explore map →</Link>
            </div>
            <div className="space-y-3">
              {gardens.map((g) => (
                <Link key={g.id} to="/community-garden" className="flex items-center gap-4 rounded-2xl border border-forest/10 bg-cream/60 p-3 transition hover:border-sage">
                  <img src={resolveImg(g.imageUrl)} alt={g.name} className="h-20 w-24 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-forest">{g.name}</div>
                    <div className="text-xs text-slate-500">{g.type} · {g.location}</div>
                    <div className="mt-1 text-xs font-semibold text-pine">{g.members?.length || 0} active member(s)</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* AI PREVIEW BANNER */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="grid items-center gap-8 rounded-3xl bg-gradient-to-br from-forest to-pine p-8 text-white shadow-card md:grid-cols-2 md:p-12">
          <div>
            <span className="badge bg-harvest/20 text-harvest">Smart Farming Tools</span>
            <h2 className="mt-3 font-display text-3xl font-bold">
              Crop Disease Detection, Voice Navigation & Soil Health Guidance
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-mint/90">
              Upload leaf images for Gemini Vision analysis (or clearly-labelled educational demo mode when no API key is configured), navigate hands-free with our English voice assistant, and plan seasons with our interactive Crop Calendar.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/disease-detection" className="btn-sage">Try Leaf Check</Link>
              <Link to="/soil-health" className="btn-outline border-white/30 bg-transparent text-white hover:bg-white/10">
                Soil Analyzer
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { label: 'Weather Forecasts', desc: 'Open-Meteo live API + tips' },
              { label: 'Mandi Price Trends', desc: 'Charts + source transparency' },
              { label: 'Crop Calendar', desc: 'Water & fertilizer reminders' },
              { label: 'Voice Commands', desc: 'Web Speech API (EN)' },
            ].map((x) => (
              <div key={x.label} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                <div className="font-bold text-mint">{x.label}</div>
                <div className="mt-1 text-xs text-white/75">{x.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-sand/50 py-14">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <h2 className="font-display text-3xl font-bold text-forest">How UzhavanHub Works</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', title: 'Choose Your Role', desc: 'Register as a Farmer, Customer, Equipment Owner, or Community Gardener.' },
              { step: '02', title: 'List or Discover', desc: 'Add farm produce, machinery, heirloom seeds, or search local listings.' },
              { step: '03', title: 'Transact & Track', desc: 'Place direct orders, request date-checked rentals, or propose seed swaps.' },
              { step: '04', title: 'Grow Together', desc: 'Use smart farming tools, weather alerts, and forum wisdom every season.' },
            ].map((item) => (
              <div key={item.step} className="card text-left">
                <span className="font-display text-3xl font-bold text-harvest">{item.step}</span>
                <h3 className="mt-2 font-display text-lg font-bold text-forest">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SAMPLE TESTIMONIALS (CLEARLY LABELLED) */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="text-center">
          <span className="badge bg-amber-100 text-amber-800">Sample Illustrative Testimonials (Demo Placeholder)</span>
          <h2 className="mt-2 font-display text-3xl font-bold text-forest">Designed for Every Member of Agriculture</h2>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { name: 'Sample Farmer Profile', role: 'Pollachi Grower', quote: 'Managing stock, accepting orders, and checking tractor availability in one dashboard saves hours every week.' },
            { name: 'Sample Customer Profile', role: 'Coimbatore Home Cook', quote: 'Knowing which farm grew my shallots and tracking the live order stages builds genuine trust.' },
            { name: 'Sample Gardener Profile', role: 'Urban Terrace Collective', quote: 'The seed exchange workflow and garden tips help new terrace gardeners start organically with confidence.' },
          ].map((t) => (
            <div key={t.name} className="card">
              <p className="text-sm italic text-slate-600">“{t.quote}”</p>
              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="font-semibold text-forest">{t.name}</div>
                <div className="text-xs text-slate-500">{t.role} · Illustrative Quote</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-6">
        <div className="card flex flex-col items-center justify-between gap-4 bg-mint/50 p-8 text-center md:flex-row md:text-left">
          <div>
            <h2 className="font-display text-2xl font-bold text-forest">Ready to explore UzhavanHub?</h2>
            <p className="mt-1 text-sm text-slate-600">Create your free role-based account or sign in with the demo credentials on the login page.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/login" className="btn-outline">Sign In</Link>
            <Link to="/register" className="btn-primary">Create Account</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
