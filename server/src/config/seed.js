import bcrypt from 'bcryptjs';
import { db } from './database.js';
import { env } from './env.js';

export async function seedDatabaseIfEmpty() {
  const existingUsers = await db.count('users');
  if (existingUsers > 0) {
    return { seeded: false, reason: 'Database already populated' };
  }

  console.log('[Seed] Initializing UzhavanHub sample dataset...');

  const passDemo = await bcrypt.hash('Demo@1234', 10);
  const passAdmin = await bcrypt.hash(env.adminPassword, 10);

  const admin = await db.insert('users', {
    name: 'UzhavanHub Admin',
    email: env.adminEmail,
    passwordHash: passAdmin,
    role: 'admin',
    phone: '+91 98400 00001',
    location: 'Coimbatore, Tamil Nadu',
    bio: 'Platform administrator managing users, listings, and community safety.',
    avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&q=80',
    wishlist: [],
    isActive: true,
    ratingAvg: 5,
    ratingCount: 1,
  });

  const farmer1 = await db.insert('users', {
    name: 'Muthuvel Farms',
    email: 'farmer@uzhavanhub.in',
    passwordHash: passDemo,
    role: 'farmer',
    phone: '+91 98422 11223',
    location: 'Pollachi, Coimbatore',
    farmName: 'Muthuvel Organic Farm',
    bio: 'Third-generation natural farmer cultivating heirloom vegetables, coconut, and traditional rice varieties without chemical pesticides.',
    avatarUrl: 'https://images.unsplash.com/photo-1595273670150-bd0c3c392e46?w=200&q=80',
    wishlist: [],
    isActive: true,
    ratingAvg: 4.8,
    ratingCount: 14,
  });

  const farmer2 = await db.insert('users', {
    name: 'Kavitha Selvam',
    email: 'kavitha.farmer@uzhavanhub.in',
    passwordHash: passDemo,
    role: 'farmer',
    phone: '+91 97890 33445',
    location: 'Thanjavur, Tamil Nadu',
    farmName: 'Cauvery Heritage Fields',
    bio: 'Delta farmer specializing in Mappillai Samba rice, black gram, and cold-pressed sesame oil.',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&q=80',
    wishlist: [],
    isActive: true,
    ratingAvg: 4.9,
    ratingCount: 22,
  });

  const customer = await db.insert('users', {
    name: 'Ananya Krishnan',
    email: 'customer@uzhavanhub.in',
    passwordHash: passDemo,
    role: 'customer',
    phone: '+91 94433 55667',
    location: 'RS Puram, Coimbatore',
    bio: 'Home cook supporting direct farmer trade and chemical-free family meals.',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80',
    address: {
      street: '42 Race Course Road, RS Puram',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641002',
    },
    wishlist: [],
    isActive: true,
    ratingAvg: 5,
    ratingCount: 0,
  });

  const owner = await db.insert('users', {
    name: 'Senthil Agri Rentals',
    email: 'owner@uzhavanhub.in',
    passwordHash: passDemo,
    role: 'equipment_owner',
    phone: '+91 98944 77889',
    location: 'Erode, Tamil Nadu',
    bio: 'Trusted farm machinery fleet serving Erode, Tiruppur, and Coimbatore with maintained equipment and optional operators.',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80',
    wishlist: [],
    isActive: true,
    ratingAvg: 4.7,
    ratingCount: 18,
  });

  const gardener = await db.insert('users', {
    name: 'Priya Balasubramanian',
    email: 'gardener@uzhavanhub.in',
    passwordHash: passDemo,
    role: 'gardener',
    phone: '+91 95001 66778',
    location: 'Peelamedu, Coimbatore',
    bio: 'Terrace gardening mentor and seed saver coordinating urban composting workshops.',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80',
    wishlist: [],
    isActive: true,
    ratingAvg: 4.9,
    ratingCount: 9,
  });

  // Marketplace Products
  const productsSeed = [
    {
      farmerId: farmer1.id,
      farmerName: farmer1.name,
      farmerPhone: farmer1.phone,
      name: 'Farm-Fresh Country Tomatoes (Naatu Thakkali)',
      category: 'Vegetables',
      description: 'Naturally ripened tangy country tomatoes harvested at dawn. Ideal for rasam, curries, and chutneys.',
      price: 42,
      unit: 'kg',
      stock: 120,
      location: 'Pollachi, Coimbatore',
      isOrganic: true,
      imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&q=80',
      ratingAvg: 4.8,
      ratingCount: 6,
    },
    {
      farmerId: farmer1.id,
      farmerName: farmer1.name,
      farmerPhone: farmer1.phone,
      name: 'Tender Green Coconuts (Pollachi)',
      category: 'Fruits',
      description: 'Sweet, mineral-rich young coconuts directly from Pollachi groves. Packed same day.',
      price: 55,
      unit: 'piece',
      stock: 200,
      location: 'Pollachi, Coimbatore',
      isOrganic: true,
      imageUrl: 'https://images.unsplash.com/photo-1580984969071-a8da5656c2fb?w=600&q=80',
      ratingAvg: 4.9,
      ratingCount: 11,
    },
    {
      farmerId: farmer2.id,
      farmerName: farmer2.name,
      farmerPhone: farmer2.phone,
      name: 'Mappillai Samba Heritage Red Rice',
      category: 'Rice',
      description: 'Hand-pounded traditional Tamil Nadu heirloom red rice, high in iron, fiber, and antioxidants.',
      price: 118,
      unit: 'kg',
      stock: 85,
      location: 'Thanjavur, Tamil Nadu',
      isOrganic: true,
      imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80',
      ratingAvg: 5.0,
      ratingCount: 15,
    },
    {
      farmerId: farmer2.id,
      farmerName: farmer2.name,
      farmerPhone: farmer2.phone,
      name: 'Whole Black Gram (Urad Dal)',
      category: 'Pulses',
      description: 'Unpolished delta-grown black gram producing rich, fluffy idli and dosa batter.',
      price: 145,
      unit: 'kg',
      stock: 60,
      location: 'Thanjavur, Tamil Nadu',
      isOrganic: false,
      imageUrl: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=600&q=80',
      ratingAvg: 4.7,
      ratingCount: 8,
    },
    {
      farmerId: farmer1.id,
      farmerName: farmer1.name,
      farmerPhone: farmer1.phone,
      name: 'Small Red Shallots (Chinna Vengayam)',
      category: 'Vegetables',
      description: 'Aromatic farm-cured small onions stored in ventilated bamboo baskets.',
      price: 88,
      unit: 'kg',
      stock: 90,
      location: 'Pollachi, Coimbatore',
      isOrganic: true,
      imageUrl: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=600&q=80',
      ratingAvg: 4.6,
      ratingCount: 5,
    },
    {
      farmerId: farmer2.id,
      farmerName: farmer2.name,
      farmerPhone: farmer2.phone,
      name: 'Organic Pearl Millet (Kambu) Grains',
      category: 'Grains',
      description: 'Sun-dried native pearl millet rich in calcium and cooling energy for summer porridges.',
      price: 68,
      unit: 'kg',
      stock: 110,
      location: 'Madurai, Tamil Nadu',
      isOrganic: true,
      imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600&q=80',
      ratingAvg: 4.8,
      ratingCount: 7,
    },
    {
      farmerId: farmer1.id,
      farmerName: farmer1.name,
      farmerPhone: farmer1.phone,
      name: 'Fresh A2 Desi Cow Milk',
      category: 'Dairy Products',
      description: 'Morning-milked A2 milk from free-grazing Kangayam cows, delivered in glass bottles locally.',
      price: 75,
      unit: 'litre',
      stock: 40,
      location: 'Pollachi, Coimbatore',
      isOrganic: true,
      imageUrl: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&q=80',
      ratingAvg: 4.9,
      ratingCount: 12,
    },
    {
      farmerId: farmer2.id,
      farmerName: farmer2.name,
      farmerPhone: farmer2.phone,
      name: 'Panchagavya Natural Growth Promoter',
      category: 'Natural Farming Products',
      description: 'Traditional fermented organic bio-stimulant supporting leaf vigor and beneficial soil microbes.',
      price: 220,
      unit: 'litre',
      stock: 50,
      location: 'Erode, Tamil Nadu',
      isOrganic: true,
      imageUrl: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=80',
      ratingAvg: 4.8,
      ratingCount: 4,
    },
    {
      farmerId: farmer1.id,
      farmerName: farmer1.name,
      farmerPhone: farmer1.phone,
      name: 'Cold-Pressed Organic Jaggery Powder',
      category: 'Organic Products',
      description: 'Chemical-free sugarcane jaggery powder made in small batches with zero sulfur bleaching.',
      price: 110,
      unit: 'kg',
      stock: 75,
      location: 'Erode, Tamil Nadu',
      isOrganic: true,
      imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=600&q=80',
      ratingAvg: 4.7,
      ratingCount: 9,
    },
    {
      farmerId: farmer2.id,
      farmerName: farmer2.name,
      farmerPhone: farmer2.phone,
      name: 'Heirloom Brinjal & Okra Seed Pack',
      category: 'Seeds',
      description: 'Open-pollinated kitchen garden starter seed pack (2 varieties, ~120 seeds).',
      price: 95,
      unit: 'pack',
      stock: 45,
      location: 'Salem, Tamil Nadu',
      isOrganic: true,
      imageUrl: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=600&q=80',
      ratingAvg: 4.9,
      ratingCount: 6,
    },
  ];

  const insertedProducts = [];
  for (const p of productsSeed) {
    insertedProducts.push(await db.insert('products', { ...p, isActive: true }));
  }

  // Sample Orders (for analytics & tracking preview)
  await db.insert('orders', {
    orderCode: 'UH-ORD-1001',
    customerId: customer.id,
    customerName: customer.name,
    customerPhone: customer.phone,
    farmerId: farmer1.id,
    farmerName: farmer1.name,
    items: [
      {
        productId: insertedProducts[0].id,
        name: insertedProducts[0].name,
        price: 42,
        unit: 'kg',
        qty: 5,
        subtotal: 210,
        imageUrl: insertedProducts[0].imageUrl,
      },
      {
        productId: insertedProducts[1].id,
        name: insertedProducts[1].name,
        price: 55,
        unit: 'piece',
        qty: 4,
        subtotal: 220,
        imageUrl: insertedProducts[1].imageUrl,
      },
    ],
    totalAmount: 430,
    deliveryAddress: customer.address,
    paymentMethod: 'COD',
    paymentModeLabel: 'Cash on Delivery (Demo Order)',
    paymentStatus: 'cod_due',
    status: 'Delivered',
    deliveryPerson: 'Karthik (Local Hub)',
    estimatedDelivery: 'Delivered',
    timeline: [
      { status: 'Pending', note: 'Order placed by customer', updatedBy: customer.name, at: new Date(Date.now() - 86400000 * 4).toISOString() },
      { status: 'Accepted', note: 'Farmer accepted order', updatedBy: farmer1.name, at: new Date(Date.now() - 86400000 * 3.8).toISOString() },
      { status: 'Packed', note: 'Fresh produce packed in crates', updatedBy: farmer1.name, at: new Date(Date.now() - 86400000 * 3).toISOString() },
      { status: 'Shipped', note: 'Dispatched from Pollachi', updatedBy: farmer1.name, at: new Date(Date.now() - 86400000 * 2).toISOString() },
      { status: 'Out for Delivery', note: 'Assigned to Karthik', updatedBy: farmer1.name, at: new Date(Date.now() - 86400000 * 1.2).toISOString() },
      { status: 'Delivered', note: 'Delivered to RS Puram', updatedBy: farmer1.name, at: new Date(Date.now() - 86400000 * 1).toISOString() },
    ],
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  });

  await db.insert('orders', {
    orderCode: 'UH-ORD-1002',
    customerId: customer.id,
    customerName: customer.name,
    customerPhone: customer.phone,
    farmerId: farmer1.id,
    farmerName: farmer1.name,
    items: [
      {
        productId: insertedProducts[4].id,
        name: insertedProducts[4].name,
        price: 88,
        unit: 'kg',
        qty: 3,
        subtotal: 264,
        imageUrl: insertedProducts[4].imageUrl,
      },
    ],
    totalAmount: 264,
    deliveryAddress: customer.address,
    paymentMethod: 'UPI_DEMO',
    paymentModeLabel: 'Demo Payment Mode — No real money charged',
    paymentStatus: 'demo_paid',
    status: 'Packed',
    deliveryPerson: '',
    estimatedDelivery: 'Within 2 days',
    timeline: [
      { status: 'Pending', note: 'Order placed by customer', updatedBy: customer.name, at: new Date(Date.now() - 86400000 * 1).toISOString() },
      { status: 'Accepted', note: 'Farmer confirmed stock', updatedBy: farmer1.name, at: new Date(Date.now() - 43200000).toISOString() },
      { status: 'Packed', note: 'Cured and bagged for pickup', updatedBy: farmer1.name, at: new Date(Date.now() - 14400000).toISOString() },
    ],
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  });

  // Equipment Rentals
  const eq1 = await db.insert('equipment', {
    ownerId: owner.id,
    ownerName: owner.name,
    ownerPhone: owner.phone,
    name: 'Mahindra 575 DI Tractor (45 HP)',
    category: 'Tractor',
    description: 'Well-maintained 45 HP multi-utility tractor suitable for ploughing, rotavation, and haulage.',
    pricePerDay: 2200,
    location: 'Erode, Tamil Nadu',
    condition: 'Excellent',
    rentalTerms: 'Fuel excluded. Valid farmer ID required. Return before 6:00 PM on final booking day.',
    imageUrl: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=600&q=80',
    available: true,
    ratingAvg: 4.8,
    ratingCount: 9,
  });

  await db.insert('equipment', {
    ownerId: owner.id,
    ownerName: owner.name,
    ownerPhone: owner.phone,
    name: 'Honda 9 HP Power Tiller',
    category: 'Power Tiller',
    description: 'Compact rotary power tiller ideal for coconut groves, inter-cultivation, and wet paddy fields.',
    pricePerDay: 850,
    location: 'Coimbatore, Tamil Nadu',
    condition: 'Good',
    rentalTerms: 'Basic operating demo included on pickup. Refundable ₹1,000 maintenance deposit.',
    imageUrl: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=600&q=80',
    available: true,
    ratingAvg: 4.7,
    ratingCount: 6,
  });

  await db.insert('equipment', {
    ownerId: farmer1.id,
    ownerName: farmer1.name,
    ownerPhone: farmer1.phone,
    name: 'Battery-Powered Knapsack Sprayer (16L)',
    category: 'Sprayer',
    description: 'Dual-motor rechargeable sprayer ideal for neem oil, Panchagavya, and organic foliar feeds.',
    pricePerDay: 250,
    location: 'Pollachi, Coimbatore',
    condition: 'Very Good',
    rentalTerms: 'Wash tank thoroughly after use. Charger included.',
    imageUrl: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?w=600&q=80',
    available: true,
    ratingAvg: 4.9,
    ratingCount: 5,
  });

  await db.insert('equipment', {
    ownerId: owner.id,
    ownerName: owner.name,
    ownerPhone: owner.phone,
    name: 'Kirloskar 5 HP Diesel Water Pump',
    category: 'Water Pump',
    description: 'High-discharge irrigation pump suitable for open wells, ponds, and seasonal water lifting.',
    pricePerDay: 600,
    location: 'Salem, Tamil Nadu',
    condition: 'Good',
    rentalTerms: '20m suction hose included. Diesel billed on actual use.',
    imageUrl: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=600&q=80',
    available: true,
    ratingAvg: 4.6,
    ratingCount: 4,
  });

  await db.insert('equipment', {
    ownerId: owner.id,
    ownerName: owner.name,
    ownerPhone: owner.phone,
    name: '9-Tyne Multi-Crop Seed Drill',
    category: 'Seed Drill',
    description: 'Precision row spacing seed drill saving up to 25% seed cost for pulses and millets.',
    pricePerDay: 950,
    location: 'Madurai, Tamil Nadu',
    condition: 'Good',
    rentalTerms: 'Compatible with 35+ HP tractors.',
    imageUrl: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600&q=80',
    available: true,
    ratingAvg: 4.8,
    ratingCount: 3,
  });

  await db.insert('rentalBookings', {
    bookingCode: 'UH-RNT-2001',
    equipmentId: eq1.id,
    equipmentName: eq1.name,
    ownerId: owner.id,
    ownerName: owner.name,
    renterId: farmer1.id,
    renterName: farmer1.name,
    renterPhone: farmer1.phone,
    startDate: '2026-12-28',
    endDate: '2026-12-29',
    days: 2,
    pricePerDay: eq1.pricePerDay,
    totalCost: eq1.pricePerDay * 2,
    purpose: 'Pre-planting field preparation (3 acres)',
    status: 'Confirmed',
  });

  // Community Gardens
  await db.insert('gardens', {
    creatorId: gardener.id,
    creatorName: gardener.name,
    name: 'Peelamedu Green Terrace Collective',
    type: 'Terrace Garden',
    description: 'A thriving urban terrace network growing greens, brinjal, mint, and tomatoes using kitchen compost.',
    location: 'Peelamedu, Coimbatore',
    lat: 11.0285,
    lng: 77.0018,
    imageUrl: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=80',
    tips: [
      'Use 30% cocopeat + 40% red soil + 30% vermicompost for lightweight terrace grow bags.',
      'Water early morning between 6:30–8:00 AM to reduce evaporation stress.',
      'Spray diluted neem oil every 10 days to manage whiteflies organically.',
    ],
    members: [
      { userId: gardener.id, name: gardener.name, role: 'Coordinator', joinedAt: new Date(Date.now() - 86400000 * 30).toISOString() },
      { userId: customer.id, name: customer.name, role: 'Member', joinedAt: new Date(Date.now() - 86400000 * 12).toISOString() },
    ],
    pendingRequests: [],
    updates: [
      { authorId: gardener.id, authorName: gardener.name, content: 'Weekend composting demo confirmed for Sunday 8 AM! Bring dry leaves and fruit peels.', createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
    ],
  });

  await db.insert('gardens', {
    creatorId: farmer2.id,
    creatorName: farmer2.name,
    name: 'Cauvery Organic Seed & Plot Hub',
    type: 'Community Plot',
    description: 'Shared 1-acre learning plot demonstrating SRI paddy, raised-bed greens, and pollinator flowers.',
    location: 'Thanjavur, Tamil Nadu',
    lat: 10.787,
    lng: 79.1378,
    imageUrl: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=600&q=80',
    tips: [
      'Intercrop marigolds along borders to attract bees and deter root-knot nematodes.',
      'Mulch pathways with paddy straw to retain soil moisture.',
    ],
    members: [
      { userId: farmer2.id, name: farmer2.name, role: 'Coordinator', joinedAt: new Date(Date.now() - 86400000 * 45).toISOString() },
    ],
    pendingRequests: [],
    updates: [
      { authorId: farmer2.id, authorName: farmer2.name, content: 'Harvested our first batch of Amaranthus and Gongura greens for local volunteers!', createdAt: new Date(Date.now() - 86400000 * 3).toISOString() },
    ],
  });

  await db.insert('gardens', {
    creatorId: farmer1.id,
    creatorName: farmer1.name,
    name: 'Madurai Youth Urban Farm',
    type: 'Urban Farm',
    description: 'Student-led weekend community garden turning vacant plots into productive herb and vegetable beds.',
    location: 'KK Nagar, Madurai',
    lat: 9.9312,
    lng: 78.1497,
    imageUrl: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=600&q=80',
    tips: [
      'Start with fast-growing coriander, spinach, and radish for quick confidence.',
      'Keep a rainwater drum near the terrace drainpipe.',
    ],
    members: [
      { userId: farmer1.id, name: farmer1.name, role: 'Coordinator', joinedAt: new Date(Date.now() - 86400000 * 20).toISOString() },
    ],
    pendingRequests: [],
    updates: [],
  });

  // Seed Exchange Listings
  const seed1 = await db.insert('seedListings', {
    ownerId: gardener.id,
    ownerName: gardener.name,
    ownerPhone: gardener.phone,
    name: 'Desi Country Tomato Seeds (Open-Pollinated)',
    category: 'Vegetable Seeds',
    quantity: '50 packets (~30 seeds each)',
    description: 'Sun-dried heirloom tomato seeds saved from pesticide-free terrace harvests. High germination rate.',
    location: 'Peelamedu, Coimbatore',
    exchangePreference: 'Looking for ridge gourd, bitter gourd, or marigold seeds',
    imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=500&q=80',
    available: true,
  });

  await db.insert('seedListings', {
    ownerId: farmer2.id,
    ownerName: farmer2.name,
    ownerPhone: farmer2.phone,
    name: 'Thooyamalli Traditional Rice Seed',
    category: 'Traditional Seeds',
    quantity: '15 kg (500g share packs)',
    description: 'Fragrant white traditional Tamil Nadu rice suited for organic delta cultivation.',
    location: 'Thanjavur, Tamil Nadu',
    exchangePreference: 'Any native millet (thinai, varagu) or heirloom pulse seeds',
    imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&q=80',
    available: true,
  });

  await db.insert('seedListings', {
    ownerId: farmer1.id,
    ownerName: farmer1.name,
    ownerPhone: farmer1.phone,
    name: 'Moringa (Murungai) Live Saplings',
    category: 'Saplings',
    quantity: '25 healthy saplings',
    description: 'Fast-growing PKM-1 variety drumstick saplings hardened in sunlight.',
    location: 'Pollachi, Coimbatore',
    exchangePreference: 'Curry leaf cuttings, lemon saplings, or flower seeds',
    imageUrl: 'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=500&q=80',
    available: true,
  });

  await db.insert('seedListings', {
    ownerId: gardener.id,
    ownerName: gardener.name,
    ownerPhone: gardener.phone,
    name: 'Organic African Marigold Seeds',
    category: 'Flower Seeds',
    quantity: '30 packets',
    description: 'Ideal companion flower for pest control and attracting beneficial pollinators.',
    location: 'Coimbatore, Tamil Nadu',
    exchangePreference: 'Herb seeds (basil, mint, coriander) or fruit seeds',
    imageUrl: 'https://images.unsplash.com/photo-1597848212624-a19eb35e2651?w=500&q=80',
    available: true,
  });

  await db.insert('seedExchanges', {
    seedId: seed1.id,
    seedName: seed1.name,
    ownerId: gardener.id,
    ownerName: gardener.name,
    requesterId: farmer1.id,
    requesterName: farmer1.name,
    offeredSeed: 'Native Bitter Gourd Seeds',
    offeredQuantity: '2 packets',
    message: 'Happy to swap seeds saved from our Pollachi monsoon crop!',
    status: 'Pending',
  });

  // Farmer Community Forum Posts
  await db.insert('forumPosts', {
    authorId: farmer1.id,
    authorName: farmer1.name,
    authorRole: 'farmer',
    title: 'Organic solution that stopped leaf curl in my tomato plot',
    category: 'Pest Control',
    content: 'Sharing what worked for us in Pollachi: alternating sour buttermilk spray (10% dilution) with cold-pressed neem oil (5 ml/L) every 7 days significantly reduced whitefly pressure. Anyone else tried yellow sticky traps alongside?',
    imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&q=80',
    likes: [farmer2.id, gardener.id],
    comments: [
      {
        id: 'cmt-1',
        authorId: gardener.id,
        authorName: gardener.name,
        authorRole: 'gardener',
        content: 'Yes! Yellow sticky traps placed right at canopy height catch adult whiteflies early on terraces too.',
        createdAt: new Date(Date.now() - 86400000 * 1.5).toISOString(),
      },
    ],
    reports: [],
  });

  await db.insert('forumPosts', {
    authorId: gardener.id,
    authorName: gardener.name,
    authorRole: 'gardener',
    title: 'Best summer vegetables for sunny south-facing balconies?',
    category: 'Terrace Gardening',
    content: 'Our Peelamedu apartment terrace gets strong afternoon sun from March to May. Which leafy greens and dwarf varieties performed best for you with drip bottles or mulch?',
    imageUrl: '',
    likes: [customer.id, farmer1.id],
    comments: [
      {
        id: 'cmt-2',
        authorId: farmer2.id,
        authorName: farmer2.name,
        authorRole: 'farmer',
        content: 'Amaranthus (Arai keerai), Okra (Vendakkai), and Cluster Beans thrive in strong sun if mulched with dry leaves.',
        createdAt: new Date(Date.now() - 43200000).toISOString(),
      },
    ],
    reports: [],
  });

  // Reviews
  await db.insert('reviews', {
    targetType: 'product',
    targetId: insertedProducts[0].id,
    userId: customer.id,
    userName: customer.name,
    rating: 5,
    comment: 'Super fresh country tomatoes! Arrived firm and full of aroma.',
  });

  // Crop Calendar Plans
  await db.insert('cropPlans', {
    userId: farmer1.id,
    cropName: 'Country Tomato (PKM-1)',
    fieldName: 'North Plot — 1.5 Acres',
    plantingDate: '2026-12-01',
    harvestDate: '2027-02-20',
    wateringIntervalDays: 3,
    fertilizerSchedule: 'Day 15: Vermicompost top-dress; Day 30: Panchagavya foliar spray',
    tasks: [
      { id: 't1', title: 'Prepare raised beds & basal compost', dueDate: '2026-12-01', done: true },
      { id: 't2', title: 'Apply neem cake around root zone', dueDate: '2026-12-18', done: true },
      { id: 't3', title: 'Stake plants and install yellow sticky traps', dueDate: '2026-12-28', done: false },
      { id: 't4', title: 'First flowering foliar spray', dueDate: '2027-01-05', done: false },
    ],
  });

  // Verified Government Schemes (Official Government of India / Tamil Nadu Portals Only)
  const schemes = [
    {
      title: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
      category: 'Income Support',
      summary: 'Central sector scheme providing income support of ₹6,000 per year in three equal installments to eligible landholding farmer families.',
      eligibility: 'Small, marginal, and eligible landholding farmer families as defined in official PM-KISAN guidelines (subject to exclusion criteria).',
      documents: ['Aadhaar Card', 'Land Ownership Records', 'Active Bank Account (DBT-linked)', 'Mobile Number'],
      applicationInfo: 'Register online via the official PM-KISAN portal or through your nearest Common Service Centre (CSC).',
      officialUrl: 'https://pmkisan.gov.in/',
      lastUpdated: 'Verified reference link — check portal for current deadlines',
    },
    {
      title: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
      category: 'Crop Insurance',
      summary: 'Government-sponsored crop insurance scheme helping farmers manage financial losses caused by natural calamities, pests, and diseases.',
      eligibility: 'Farmers including sharecroppers and tenant farmers growing notified crops in notified areas.',
      documents: ['Aadhaar Card', 'Bank Passbook', 'Land / Sowing Declaration', 'Crop Details'],
      applicationInfo: 'Apply via the official PMFBY portal, participating banks, or CSC before seasonal cutoff dates.',
      officialUrl: 'https://pmfby.gov.in/',
      lastUpdated: 'Verified reference link — check portal for seasonal cutoff dates',
    },
    {
      title: 'Soil Health Card Scheme',
      category: 'Soil & Advisory',
      summary: 'Provides farmers with soil nutrient status across 12 parameters and crop-specific fertilizer recommendations.',
      eligibility: 'All farmers across India can request soil testing through State Agriculture Departments and Krishi Vigyan Kendras (KVKs).',
      documents: ['Farmer ID / Aadhaar', 'Land Survey Number', 'Soil Sample Submission'],
      applicationInfo: 'Locate testing labs and download cards from the official Soil Health Card portal.',
      officialUrl: 'https://soilhealth.dac.gov.in/',
      lastUpdated: 'Verified reference link — official Ministry of Agriculture portal',
    },
    {
      title: 'e-NAM (National Agriculture Market)',
      category: 'Market Access',
      summary: 'Pan-India electronic trading portal connecting existing APMC mandis for transparent price discovery and online bidding.',
      eligibility: 'Farmers, FPOs, and licensed traders registered with e-NAM-integrated mandis.',
      documents: ['Identity Proof', 'Bank Account Details', 'Mobile Number'],
      applicationInfo: 'Register and view mandi trade data directly on the official e-NAM portal.',
      officialUrl: 'https://enam.gov.in/',
      lastUpdated: 'Verified reference link — official e-NAM portal',
    },
    {
      title: 'Tamil Nadu Agriculture Department (Uzhavan Portal)',
      category: 'State Services',
      summary: 'Official Tamil Nadu government portal offering subsidy information, fertilizer stock status, market prices, and seed availability.',
      eligibility: 'Farmers residing in Tamil Nadu (see individual scheme guidelines on the official site).',
      documents: ['Chitta / Adangal Land Record', 'Aadhaar Card', 'Smart Ration Card (where required)'],
      applicationInfo: 'Visit the official Tamil Nadu Agriculture Department portal for live services and scheme notifications.',
      officialUrl: 'https://www.tnagrisnet.tn.gov.in/',
      lastUpdated: 'Verified reference link — official Govt. of Tamil Nadu portal',
    },
    {
      title: 'Kisan Credit Card (KCC)',
      category: 'Credit & Finance',
      summary: 'Provides timely short-term credit support to farmers for crop cultivation, post-harvest expenses, and working capital needs.',
      eligibility: 'Owner cultivators, tenant farmers, oral lessees, SHGs, and allied agriculture farmers (subject to bank norms).',
      documents: ['Completed KCC Application', 'Identity & Address Proof', 'Land Holding Proof'],
      applicationInfo: 'Apply through public sector banks, regional rural banks, cooperative banks, or official JanaSamarth portal.',
      officialUrl: 'https://www.myscheme.gov.in/schemes/kcc',
      lastUpdated: 'Verified reference link — official myScheme portal',
    },
  ];
  for (const s of schemes) {
    await db.insert('schemes', s);
  }

  // Announcements
  await db.insert('announcements', {
    title: 'Welcome to UzhavanHub v1.0',
    message: 'Payments run in Demo Payment Mode and AI disease detection / mandi prices clearly display whether live API keys or reference data are active.',
    severity: 'info',
    createdBy: admin.id,
  });

  // Reference Market Price Dataset (CLEARLY LABELLED as sample reference, never live!)
  const samplePrices = [
    { crop: 'Tomato (Naatu)', market: 'Coimbatore (Uzhavar Sandhai)', state: 'Tamil Nadu', unit: 'kg', minPrice: 32, modalPrice: 40, maxPrice: 48, date: '2026-12-20', history: [34, 36, 38, 41, 39, 40] },
    { crop: 'Small Onion (Shallots)', market: 'Pollachi Market', state: 'Tamil Nadu', unit: 'kg', minPrice: 68, modalPrice: 82, maxPrice: 95, date: '2026-12-20', history: [74, 78, 80, 85, 83, 82] },
    { crop: 'Paddy (Ponni)', market: 'Thanjavur APMC', state: 'Tamil Nadu', unit: 'quintal', minPrice: 2150, modalPrice: 2320, maxPrice: 2480, date: '2026-12-20', history: [2240, 2260, 2280, 2310, 2305, 2320] },
    { crop: 'Turmeric (Finger)', market: 'Erode Mandi', state: 'Tamil Nadu', unit: 'quintal', minPrice: 12800, modalPrice: 14100, maxPrice: 15400, date: '2026-12-20', history: [13400, 13650, 13900, 14200, 14050, 14100] },
    { crop: 'Banana (Nendran)', market: 'Madurai Mattuthavani', state: 'Tamil Nadu', unit: 'kg', minPrice: 42, modalPrice: 50, maxPrice: 58, date: '2026-12-20', history: [46, 47, 48, 52, 51, 50] },
    { crop: 'Pearl Millet (Kambu)', market: 'Salem Regulated Market', state: 'Tamil Nadu', unit: 'quintal', minPrice: 2400, modalPrice: 2650, maxPrice: 2820, date: '2026-12-20', history: [2520, 2560, 2600, 2610, 2640, 2650] },
    { crop: 'Black Gram (Urad)', market: 'Tiruchirappalli Mandi', state: 'Tamil Nadu', unit: 'quintal', minPrice: 8200, modalPrice: 8900, maxPrice: 9500, date: '2026-12-20', history: [8500, 8620, 8750, 8880, 8850, 8900] },
    { crop: 'Coconut (Pollachi)', market: 'Pollachi Cooperative', state: 'Tamil Nadu', unit: '100 nuts', minPrice: 3100, modalPrice: 3450, maxPrice: 3800, date: '2026-12-20', history: [3200, 3280, 3350, 3400, 3420, 3450] },
  ];
  for (const mp of samplePrices) {
    await db.insert('marketPrices', {
      ...mp,
      source: 'Sample Reference Dataset (Configure DATA_GOV_API_KEY for live Agmarknet mandi rates)',
      isSample: true,
    });
  }

  // Notifications
  await db.notify(farmer1.id, 'order', 'New Order UH-ORD-1002', 'Ananya Krishnan ordered Small Red Shallots (3 kg).', '/dashboard');
  await db.notify(farmer1.id, 'rental', 'Rental Confirmed', 'Tractor booking UH-RNT-2001 confirmed for Dec 28–29.', '/dashboard');
  await db.notify(customer.id, 'order', 'Order Packed', 'Order UH-ORD-1002 has been packed by Muthuvel Farms.', '/dashboard');
  await db.notify(gardener.id, 'seed', 'New Seed Exchange Request', 'Muthuvel Farms wants to swap Bitter Gourd seeds for your Desi Tomato seeds.', '/seed-exchange');

  await db.logActivity(admin.id, admin.name, 'SEED_INIT', 'Initialized sample UzhavanHub ecosystem dataset.');
  console.log('[Seed] Done! Demo accounts created (password: Demo@1234; admin uses ADMIN_PASSWORD).');
  return { seeded: true };
}
