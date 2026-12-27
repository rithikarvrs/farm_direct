import { db } from './database.js';

export async function ensureMultiRoleUpgrades() {
  // 1. Upgrade existing users to multi-role schema cleanly without losing data
  const users = await db.list('users');
  for (const u of users) {
    const patch = {};
    if (!Array.isArray(u.roles) || u.roles.length === 0) {
      if (u.role === 'admin') patch.roles = ['admin'];
      else if (u.role === 'farmer') patch.roles = ['farmer', 'customer'];
      else if (u.role === 'equipment_owner') patch.roles = ['equipment_owner', 'customer'];
      else patch.roles = [u.role || 'customer'];
    }
    if (!Array.isArray(u.selectedNeeds)) patch.selectedNeeds = [];
    if (u.profileCompleted === undefined) patch.profileCompleted = true;
    if (!Array.isArray(u.cart)) patch.cart = [];
    if (Object.keys(patch).length > 0) {
      await db.update('users', u.id, patch);
    }
  }

  // 2. Ensure sample Mango & Fertilizer listings exist so example flows work immediately
  const products = await db.list('products');
  const farmer = users.find((u) => u.email === 'farmer@uzhavanhub.in') || users.find((u) => u.role === 'farmer');
  const farmer2 = users.find((u) => u.email === 'kavitha.farmer@uzhavanhub.in') || farmer;

  for (const p of products) {
    if (p.available === undefined || !p.farmName || !p.deliveryAvailable) {
      await db.update('products', p.id, {
        available: p.available ?? p.stock > 0,
        farmName: p.farmName || p.farmerName,
        deliveryAvailable: p.deliveryAvailable || 'Home Delivery & Farm Pickup',
        contactDetails: p.contactDetails || p.farmerPhone || '',
      });
    }
  }

  const hasMango = products.some((p) => p.name?.toLowerCase().includes('mango'));
  if (!hasMango && farmer) {
    await db.insert('products', {
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerPhone: farmer.phone || '+91 98422 11223',
      contactDetails: farmer.phone || '+91 98422 11223',
      farmName: farmer.farmName || 'Muthuvel Organic Farm',
      name: 'Fresh Banganapalli & Alphonso Mangoes',
      category: 'Fruits',
      description: 'Naturally tree-ripened carbide-free sweet mangoes handpicked from Pollachi orchards.',
      price: 165,
      unit: 'kg',
      stock: 90,
      location: 'Pollachi, Coimbatore',
      deliveryAvailable: 'Local & Regional Delivery',
      isOrganic: true,
      available: true,
      imageUrl: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=600&q=80',
      ratingAvg: 4.9,
      ratingCount: 11,
      isActive: true,
    });
  }

  const hasFertilizer = products.some((p) => p.name?.toLowerCase().includes('fertilizer') || p.category === 'Fertilizers & Inputs');
  if (!hasFertilizer && farmer2) {
    await db.insert('products', {
      farmerId: farmer2.id,
      farmerName: farmer2.name,
      farmerPhone: farmer2.phone || '+91 97890 33445',
      contactDetails: farmer2.phone || '+91 97890 33445',
      farmName: farmer2.farmName || 'Cauvery Heritage Fields',
      name: 'Organic Vermicompost & Neem Cake Fertilizer',
      category: 'Fertilizers & Inputs',
      description: 'Nutrient-rich organic earthworm compost blended with cold-pressed neem cake for healthy soil and crops.',
      price: 420,
      unit: 'bag',
      stock: 65,
      location: 'Thanjavur, Tamil Nadu',
      deliveryAvailable: 'Bulk & Retail Delivery',
      isOrganic: true,
      available: true,
      imageUrl: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=80',
      ratingAvg: 4.8,
      ratingCount: 7,
      isActive: true,
    });
  }

  // 3. Ensure existing equipment items carry priceUnit
  const equipment = await db.list('equipment');
  for (const eq of equipment) {
    if (!eq.priceUnit) {
      await db.update('equipment', eq.id, {
        priceUnit: 'Daily',
        ownerContact: eq.ownerContact || eq.ownerPhone || '',
      });
    }
  }
}
