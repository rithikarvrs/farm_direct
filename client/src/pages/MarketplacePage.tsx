import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingCart,
  Star,
  MapPin,
  X,
  Phone,
  SlidersHorizontal,
  Plus,
  Store,
  ShoppingBag,
  Zap,
  Truck,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { api, formatINR, getApiError, resolveImg } from '../lib/api';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ImageUploader from '../components/ImageUploader';
import { EmptyState, Spinner } from '../components/UI';

const CATEGORIES = [
  'All',
  'Vegetables',
  'Fruits',
  'Rice',
  'Grains',
  'Pulses',
  'Organic Products',
  'Dairy Products',
  'Seeds',
  'Fertilizers & Inputs',
  'Natural Farming Products',
];

const UNITS = ['kg', 'gram', 'litre', 'ml', 'bag', 'piece', 'dozen', 'quintal', 'pack'];

export default function MarketplacePage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();

  const [mode, setMode] = useState<'buy' | 'sell'>(params.get('mode') === 'sell' ? 'sell' : 'buy');

  // Buy Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('q') || '');
  const [category, setCategory] = useState('All');
  const [locationFilter, setLocationFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [organicOnly, setOrganicOnly] = useState(false);
  const [sort, setSort] = useState('newest');

  const [selected, setSelected] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  // Sell Products state
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [showAddForm, setShowAddForm] = useState(params.get('mode') === 'sell');
  const [editingId, setEditingId] = useState<string | null>(null);
  const emptyForm = {
    name: '',
    category: 'Fruits',
    description: '',
    imageUrl: '',
    price: '',
    unit: 'kg',
    stock: '',
    farmName: user?.farmName || '',
    location: user?.farmLocation || user?.location || '',
    deliveryAvailable: 'Home Delivery & Farm Pickup',
    contactDetails: user?.phone || '',
    isOrganic: true,
  };
  const [pForm, setPForm] = useState(emptyForm);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', {
        params: {
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          location: locationFilter.trim() || undefined,
          maxPrice: maxPrice || undefined,
          organic: organicOnly ? 'true' : undefined,
          sort,
        },
      });
      setProducts(data.products || []);
    } catch (err) {
      toast(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadMyProducts = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/products/mine');
      setMyProducts(data.products || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadProducts();
  }, [category, organicOnly, sort]);

  useEffect(() => {
    if (user && mode === 'sell') loadMyProducts();
  }, [user, mode]);

  useEffect(() => {
    const q = params.get('mode');
    if (q === 'sell') {
      setMode('sell');
      setShowAddForm(true);
    }
  }, [params]);

  const openDetails = async (p: Product) => {
    setSelected(p);
    try {
      const { data } = await api.get(`/products/${p.id}`);
      setSelected(data.product);
      setReviews(data.reviews || []);
    } catch {
      setReviews([]);
    }
  };

  const toggleWishlist = async (productId: string) => {
    if (!user) {
      toast('Please log in to save items to your wishlist.', 'info');
      return;
    }
    try {
      const { data } = await api.post(`/products/${productId}/wishlist`);
      toast(data.saved ? 'Saved to wishlist' : 'Removed from wishlist');
      refreshUser();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const handleAddToCart = async (p: Product) => {
    try {
      await addItem(p, 1);
      toast(`Added ${p.name} to cart`);
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const handleBuyNow = async (p: Product) => {
    try {
      await addItem(p, 1);
      navigate('/cart');
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selected) {
      toast('Log in to post a review.', 'info');
      return;
    }
    try {
      await api.post(`/products/${selected.id}/reviews`, { rating, comment });
      toast('Review added!');
      setComment('');
      openDetails(selected);
      loadProducts();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const submitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Please log in to list a product.', 'info');
      navigate('/login');
      return;
    }
    try {
      const payload = {
        ...pForm,
        price: Number(pForm.price),
        stock: Number(pForm.stock),
      };
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        toast('Product updated successfully!');
      } else {
        await api.post('/products', payload);
        toast('Product published to the marketplace!');
      }
      setEditingId(null);
      setPForm(emptyForm);
      setShowAddForm(false);
      await loadMyProducts();
      await loadProducts();
      await refreshUser();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const toggleProductAvailability = async (id: string) => {
    try {
      const { data } = await api.put(`/products/${id}/toggle-availability`);
      toast(data.product.available ? 'Product marked Available' : 'Product marked Unavailable');
      loadMyProducts();
      loadProducts();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const deleteProduct = async (id: string) => {
    if (!window.confirm('Delete this product listing?')) return;
    try {
      await api.delete(`/products/${id}`);
      toast('Product deleted');
      loadMyProducts();
      loadProducts();
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const wishlist = new Set(user?.wishlist || []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest sm:text-4xl">
            Agricultural Product Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Buy fresh harvests & fertilizers directly, or sell your own farm products — all from one account.
          </p>
        </div>

        {/* Section Switcher: Buy Products vs Sell Products */}
        <div className="flex gap-2 rounded-full border border-forest/15 bg-white p-1 shadow-soft">
          <button
            onClick={() => {
              setMode('buy');
              setParams({});
            }}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              mode === 'buy' ? 'bg-forest text-white' : 'text-forest hover:bg-mint/40'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Buy Products
          </button>
          <button
            onClick={() => {
              setMode('sell');
              setParams({ mode: 'sell' });
              if (user) loadMyProducts();
            }}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              mode === 'sell' ? 'bg-forest text-white' : 'text-forest hover:bg-mint/40'
            }`}
          >
            <Store className="h-3.5 w-3.5" /> Sell Products
          </button>
        </div>
      </div>

      {mode === 'sell' ? (
        <div className="space-y-6">
          <div className="card flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-forest to-pine text-white">
            <div>
              <h2 className="font-display text-2xl font-bold">Sell Your Agricultural Products</h2>
              <p className="text-xs text-mint/85">
                Orders placed for your listings automatically appear inside your <strong>My Sales / Received Orders</strong> page.
              </p>
            </div>
            <button
              onClick={() => {
                if (!user) return navigate('/login');
                setEditingId(null);
                setPForm({
                  ...emptyForm,
                  farmName: user?.farmName || '',
                  location: user?.farmLocation || user?.location || '',
                  contactDetails: user?.phone || '',
                });
                setShowAddForm((v) => !v);
              }}
              className="btn-accent"
            >
              <Plus className="h-4 w-4" /> Add Product
            </button>
          </div>

          {!user ? (
            <EmptyState
              title="Log in to sell products"
              description="Sign in or register once to buy, sell, and rent equipment from the same account."
              action={
                <button onClick={() => navigate('/login')} className="btn-primary">
                  Sign In / Register
                </button>
              }
            />
          ) : (
            <>
              {showAddForm && (
                <form onSubmit={submitProduct} className="card space-y-4 border-l-4 border-l-sage">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold text-forest">
                      {editingId ? 'Edit Product Details' : 'Add Product Details'}
                    </h3>
                    <button type="button" onClick={() => setShowAddForm(false)}><X className="h-5 w-5" /></button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="label">Product Name *</label>
                      <input required className="input" placeholder="e.g. Fresh Alphonso Mango" value={pForm.name} onChange={(e) => setPForm({ ...pForm, name: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Product Category *</label>
                      <select className="input" value={pForm.category} onChange={(e) => setPForm({ ...pForm, category: e.target.value })}>
                        {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Price (₹) *</label>
                      <input required type="number" min={1} className="input" placeholder="e.g. 160" value={pForm.price} onChange={(e) => setPForm({ ...pForm, price: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Available Quantity *</label>
                      <input required type="number" min={0} className="input" placeholder="e.g. 50" value={pForm.stock} onChange={(e) => setPForm({ ...pForm, stock: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Unit *</label>
                      <select className="input" value={pForm.unit} onChange={(e) => setPForm({ ...pForm, unit: e.target.value })}>
                        {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Farm Name *</label>
                      <input required className="input" placeholder="e.g. Green Valley Orchard" value={pForm.farmName} onChange={(e) => setPForm({ ...pForm, farmName: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Farm Location *</label>
                      <input required className="input" placeholder="e.g. Pollachi, Coimbatore" value={pForm.location} onChange={(e) => setPForm({ ...pForm, location: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Delivery Availability</label>
                      <select className="input" value={pForm.deliveryAvailable} onChange={(e) => setPForm({ ...pForm, deliveryAvailable: e.target.value })}>
                        <option>Home Delivery & Farm Pickup</option>
                        <option>Local & Regional Delivery</option>
                        <option>Farm Pickup Only</option>
                        <option>Bulk & Retail Delivery</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Contact Details *</label>
                      <input required className="input" placeholder="Phone number" value={pForm.contactDetails} onChange={(e) => setPForm({ ...pForm, contactDetails: e.target.value })} />
                    </div>
                  </div>

                  <div>
                    <label className="label">Product Description</label>
                    <textarea rows={2} className="input" placeholder="Freshness, variety, harvest date, organic certifications..." value={pForm.description} onChange={(e) => setPForm({ ...pForm, description: e.target.value })} />
                  </div>

                  <ImageUploader label="Product Image" value={pForm.imageUrl} onChange={(url) => setPForm({ ...pForm, imageUrl: url })} />

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-forest">
                    <input type="checkbox" checked={pForm.isOrganic} onChange={(e) => setPForm({ ...pForm, isOrganic: e.target.checked })} />
                    Organic / Natural Farming Product
                  </label>

                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary px-6 py-2.5">
                      {editingId ? 'Save Changes' : 'Publish Product'}
                    </button>
                    <button type="button" onClick={() => setShowAddForm(false)} className="btn-outline">Cancel</button>
                  </div>
                </form>
              )}

              <div>
                <h3 className="mb-3 font-display text-2xl font-bold text-forest">
                  My Listed Products ({myProducts.length})
                </h3>
                {myProducts.length === 0 ? (
                  <EmptyState
                    title="You haven’t listed any products yet"
                    description="Click 'Add Product' above to publish your first agricultural product."
                    action={
                      <button onClick={() => setShowAddForm(true)} className="btn-primary">
                        <Plus className="h-4 w-4" /> Add Product
                      </button>
                    }
                  />
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {myProducts.map((p) => (
                      <div key={p.id} className="card flex flex-col p-4">
                        <div className="relative">
                          <img src={resolveImg(p.imageUrl)} alt={p.name} className="h-40 w-full rounded-xl object-cover" />
                          <span className={`badge absolute left-2 top-2 ${p.available === false ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}>
                            {p.available === false ? 'Unavailable' : 'Active'}
                          </span>
                        </div>
                        <div className="mt-2 font-bold text-forest">{p.name}</div>
                        <div className="text-xs text-slate-500">
                          {p.category} · <strong>{formatINR(p.price)}/{p.unit}</strong> · Stock: <strong>{p.stock}</strong>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">{p.farmName} · {p.location}</div>
                        <div className="mt-3 flex gap-1.5">
                          <button
                            onClick={() => {
                              setEditingId(p.id);
                              setPForm({
                                name: p.name,
                                category: p.category,
                                description: p.description || '',
                                imageUrl: p.imageUrl || '',
                                price: String(p.price),
                                unit: p.unit,
                                stock: String(p.stock),
                                farmName: p.farmName || '',
                                location: p.location,
                                deliveryAvailable: p.deliveryAvailable || 'Home Delivery & Farm Pickup',
                                contactDetails: p.contactDetails || p.farmerPhone || '',
                                isOrganic: Boolean(p.isOrganic),
                              });
                              setShowAddForm(true);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="btn-outline flex-1 py-1.5 text-xs"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => toggleProductAvailability(p.id)}
                            title={p.available === false ? 'Mark Available' : 'Mark Unavailable'}
                            className="btn-outline px-2.5 py-1.5 text-xs"
                          >
                            {p.available === false ? <Eye className="h-3.5 w-3.5 text-emerald-700" /> : <EyeOff className="h-3.5 w-3.5 text-amber-700" />}
                          </button>
                          <button onClick={() => deleteProduct(p.id)} className="btn-danger px-2.5 py-1.5 text-xs">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="card mb-6 space-y-4">
            <div className="grid gap-3 md:grid-cols-5">
              <div className="relative md:col-span-2">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  className="input pl-9"
                  placeholder="Search Mango, Fertilizer, Rice, Tomato..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadProducts()}
                />
              </div>
              <input
                className="input"
                placeholder="Location (e.g. Pollachi)"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadProducts()}
              />
              <input type="number" className="input" placeholder="Max price (₹)" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
              <button onClick={loadProducts} className="btn-primary">
                <SlidersHorizontal className="h-4 w-4" /> Search
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      category === c ? 'bg-forest text-white' : 'bg-cream text-forest hover:bg-mint'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 text-xs">
                <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-forest">
                  <input type="checkbox" checked={organicOnly} onChange={(e) => setOrganicOnly(e.target.checked)} className="rounded border-slate-300" />
                  Organic Only
                </label>
                <select className="input py-1.5 text-xs" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: Low → High</option>
                  <option value="price_desc">Price: High → Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <Spinner text="Loading fresh produce…" />
          ) : products.length === 0 ? (
            <EmptyState
              title="No products matched your search"
              description="Try searching 'Mango', 'Fertilizer', or clearing filters."
              action={
                <button
                  onClick={() => {
                    setSearch('');
                    setLocationFilter('');
                    setMaxPrice('');
                    setCategory('All');
                    setOrganicOnly(false);
                    setTimeout(loadProducts, 0);
                  }}
                  className="btn-outline"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => {
                const wished = wishlist.has(p.id);
                const outOfStock = p.stock <= 0;
                return (
                  <div key={p.id} className="card flex flex-col overflow-hidden p-0 transition hover:-translate-y-1">
                    <div className="relative h-44 cursor-pointer bg-mint/40" onClick={() => openDetails(p)}>
                      <img src={resolveImg(p.imageUrl)} alt={p.name} className="h-full w-full object-cover" />
                      {p.isOrganic && <span className="badge absolute left-3 top-3 bg-forest text-mint">Organic</span>}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(p.id);
                        }}
                        aria-label="Add to wishlist"
                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"
                      >
                        <Heart className={`h-4 w-4 ${wished ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-pine">{p.category}</span>
                        <span className="flex items-center gap-0.5 font-semibold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {p.ratingAvg || 'New'}
                        </span>
                      </div>
                      <button onClick={() => openDetails(p)} className="mt-1 line-clamp-1 text-left font-semibold text-slate-900 hover:text-forest">
                        {p.name}
                      </button>
                      <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {p.farmName || p.farmerName} · Seller: {p.farmerName}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3" /> {p.location}
                      </div>
                      <div className="mt-2 flex items-baseline justify-between">
                        <span className="text-lg font-bold text-forest">
                          {formatINR(p.price)} <span className="text-xs font-normal text-slate-500">/ {p.unit}</span>
                        </span>
                        <span className={`text-xs font-semibold ${outOfStock ? 'text-rose-600' : 'text-emerald-700'}`}>
                          {outOfStock ? 'Out of stock' : `${p.stock} ${p.unit}`}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-1.5">
                        <button
                          disabled={outOfStock}
                          onClick={() => handleAddToCart(p)}
                          className="btn-sage px-2 py-2 text-[11px]"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
                        </button>
                        <button
                          disabled={outOfStock}
                          onClick={() => handleBuyNow(p)}
                          className="btn-accent px-2 py-2 text-[11px]"
                        >
                          <Zap className="h-3.5 w-3.5" /> Buy Now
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

      {/* Product Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={() => setSelected(null)}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-card" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="badge bg-mint text-forest">{selected.category}</span>
                <h2 className="mt-1 font-display text-2xl font-bold text-forest">{selected.name}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-full p-2 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <img src={resolveImg(selected.imageUrl)} alt={selected.name} className="h-56 w-full rounded-2xl object-cover" />
              <div className="flex flex-col justify-between">
                <div>
                  <div className="text-2xl font-bold text-forest">
                    {formatINR(selected.price)} <span className="text-sm font-normal text-slate-500">/ {selected.unit}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{selected.description || 'Fresh agricultural produce.'}</p>
                  <div className="mt-3 space-y-1 rounded-xl bg-cream/70 p-3 text-xs text-slate-700">
                    <div><strong>Seller:</strong> {selected.farmerName}</div>
                    <div><strong>Farm:</strong> {selected.farmName || selected.farmerName}</div>
                    <div className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-pine" /> {selected.location}</div>
                    <div className="flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-pine" /> {selected.deliveryAvailable || 'Home Delivery & Farm Pickup'}</div>
                    {(selected.contactDetails || selected.farmerPhone) && (
                      <div className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-pine" /> {selected.contactDetails || selected.farmerPhone}</div>
                    )}
                    <div><strong>Available:</strong> {selected.stock} {selected.unit}</div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button disabled={selected.stock <= 0} onClick={() => handleAddToCart(selected)} className="btn-sage">
                    <ShoppingCart className="h-4 w-4" /> Add to Cart
                  </button>
                  <button disabled={selected.stock <= 0} onClick={() => handleBuyNow(selected)} className="btn-accent">
                    <Zap className="h-4 w-4" /> Buy Now
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <h3 className="font-display text-lg font-bold text-forest">Ratings & Reviews ({reviews.length})</h3>
              <form onSubmit={submitReview} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <select className="input sm:w-28" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>)}
                </select>
                <input required className="input flex-1" placeholder="Write a review..." value={comment} onChange={(e) => setComment(e.target.value)} />
                <button className="btn-sage shrink-0 px-4" type="submit">Post</button>
              </form>
              <div className="mt-4 space-y-2.5">
                {reviews.length === 0 ? (
                  <p className="text-xs text-slate-400">No reviews yet.</p>
                ) : (
                  reviews.map((r) => (
                    <div key={r.id} className="rounded-xl bg-cream/60 p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-forest">{r.userName}</span>
                        <span className="text-xs text-amber-600">{'★'.repeat(r.rating)}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
