import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['farmer', 'customer', 'equipment_owner', 'gardener', 'admin'],
      required: true,
      index: true,
    },
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    bio: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    farmName: { type: String, default: '' },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
    },
    wishlist: [{ type: String }],
    isActive: { type: Boolean, default: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const productSchema = new Schema(
  {
    farmerId: { type: String, required: true, index: true },
    farmerName: { type: String, required: true },
    farmerPhone: { type: String, default: '' },
    name: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      enum: [
        'Vegetables',
        'Fruits',
        'Rice',
        'Grains',
        'Pulses',
        'Organic Products',
        'Dairy Products',
        'Seeds',
        'Natural Farming Products',
      ],
      required: true,
      index: true,
    },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'kg' },
    stock: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, default: '' },
    location: { type: String, required: true, index: true },
    isOrganic: { type: Boolean, default: false },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const orderSchema = new Schema(
  {
    orderCode: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    farmerId: { type: String, required: true, index: true },
    farmerName: { type: String, required: true },
    items: [
      {
        productId: String,
        name: String,
        price: Number,
        unit: String,
        qty: Number,
        subtotal: Number,
        imageUrl: String,
      },
    ],
    totalAmount: { type: Number, required: true },
    deliveryAddress: {
      name: String,
      phone: String,
      street: String,
      city: String,
      pincode: String,
    },
    paymentMethod: { type: String, enum: ['COD', 'UPI_DEMO', 'CARD_DEMO'], default: 'COD' },
    paymentModeLabel: { type: String, default: 'Demo Payment Mode — No real money charged' },
    paymentStatus: { type: String, enum: ['pending', 'demo_paid', 'cod_due'], default: 'pending' },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    deliveryPerson: { type: String, default: '' },
    estimatedDelivery: { type: String, default: '' },
    timeline: [
      {
        status: String,
        note: String,
        updatedBy: String,
        at: String,
      },
    ],
  },
  { timestamps: true }
);

const equipmentSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true },
    ownerPhone: { type: String, default: '' },
    name: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      enum: [
        'Tractor',
        'Power Tiller',
        'Harvester',
        'Sprayer',
        'Water Pump',
        'Seed Drill',
        'Plough',
        'Agricultural Vehicles',
        'Other Farming Tools',
      ],
      required: true,
      index: true,
    },
    description: { type: String, default: '' },
    pricePerDay: { type: Number, required: true, min: 0 },
    location: { type: String, required: true, index: true },
    condition: { type: String, default: 'Good' },
    rentalTerms: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    available: { type: Boolean, default: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const rentalBookingSchema = new Schema(
  {
    bookingCode: { type: String, required: true, unique: true },
    equipmentId: { type: String, required: true, index: true },
    equipmentName: { type: String, required: true },
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true },
    renterId: { type: String, required: true, index: true },
    renterName: { type: String, required: true },
    renterPhone: { type: String, default: '' },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    days: { type: Number, required: true },
    pricePerDay: { type: Number, required: true },
    totalCost: { type: Number, required: true },
    purpose: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Rejected', 'Completed', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
  },
  { timestamps: true }
);

const gardenSchema = new Schema(
  {
    creatorId: { type: String, required: true },
    creatorName: { type: String, required: true },
    name: { type: String, required: true, index: true },
    type: { type: String, enum: ['Terrace Garden', 'Community Plot', 'School Garden', 'Urban Farm'], default: 'Community Plot' },
    description: { type: String, default: '' },
    location: { type: String, required: true, index: true },
    lat: { type: Number, default: 11.0168 },
    lng: { type: Number, default: 76.9558 },
    imageUrl: { type: String, default: '' },
    tips: [{ type: String }],
    members: [{ userId: String, name: String, role: String, joinedAt: String }],
    pendingRequests: [{ userId: String, name: String, note: String, requestedAt: String }],
    updates: [{ authorId: String, authorName: String, content: String, createdAt: String }],
  },
  { timestamps: true }
);

const seedListingSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true },
    ownerPhone: { type: String, default: '' },
    name: { type: String, required: true, index: true },
    category: {
      type: String,
      enum: ['Vegetable Seeds', 'Fruit Seeds', 'Flower Seeds', 'Traditional Seeds', 'Organic Seeds', 'Saplings'],
      required: true,
      index: true,
    },
    quantity: { type: String, required: true },
    description: { type: String, default: '' },
    location: { type: String, required: true, index: true },
    exchangePreference: { type: String, default: 'Open to any traditional or vegetable seeds' },
    imageUrl: { type: String, default: '' },
    available: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const seedExchangeSchema = new Schema(
  {
    seedId: { type: String, required: true, index: true },
    seedName: { type: String, required: true },
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true },
    requesterId: { type: String, required: true, index: true },
    requesterName: { type: String, required: true },
    offeredSeed: { type: String, required: true },
    offeredQuantity: { type: String, required: true },
    message: { type: String, default: '' },
    status: { type: String, enum: ['Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'], default: 'Pending' },
  },
  { timestamps: true }
);

export const mongooseModels = {
  users: mongoose.models.User || mongoose.model('User', userSchema),
  products: mongoose.models.Product || mongoose.model('Product', productSchema),
  orders: mongoose.models.Order || mongoose.model('Order', orderSchema),
  equipment: mongoose.models.Equipment || mongoose.model('Equipment', equipmentSchema),
  rentalBookings: mongoose.models.RentalBooking || mongoose.model('RentalBooking', rentalBookingSchema),
  gardens: mongoose.models.CommunityGarden || mongoose.model('CommunityGarden', gardenSchema),
  seedListings: mongoose.models.SeedListing || mongoose.model('SeedListing', seedListingSchema),
  seedExchanges: mongoose.models.SeedExchange || mongoose.model('SeedExchange', seedExchangeSchema),
};

export const COLLECTIONS = [
  'users',
  'products',
  'orders',
  'equipment',
  'rentalBookings',
  'gardens',
  'seedListings',
  'seedExchanges',
  'diseaseReports',
  'cropPlans',
  'soilReports',
  'forumPosts',
  'reviews',
  'notifications',
  'messages',
  'reports',
  'schemes',
  'announcements',
  'activityLogs',
  'marketPrices',
];
