export type UserRole = 'farmer' | 'customer' | 'equipment_owner' | 'gardener' | 'admin';

export type UserNeed =
  | 'buy_products'
  | 'sell_products'
  | 'rent_equipment'
  | 'list_equipment'
  | 'explore_services';

export interface Address {
  name?: string;
  phone?: string;
  street?: string;
  district?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roles: UserRole[];
  selectedNeeds?: UserNeed[];
  profileCompleted?: boolean;
  phone?: string;
  addressText?: string;
  district?: string;
  state?: string;
  location?: string;
  bio?: string;
  avatarUrl?: string;
  // Farmer profile fields
  farmName?: string;
  farmLocation?: string;
  farmType?: string;
  mainCrops?: string;
  farmDescription?: string;
  // Equipment owner profile fields
  ownerName?: string;
  businessName?: string;
  equipmentLocation?: string;
  ownerContact?: string;
  address?: Address;
  wishlist?: string[];
  isActive?: boolean;
  ratingAvg?: number;
  ratingCount?: number;
  createdAt?: string;
}

export interface Product {
  id: string;
  farmerId: string;
  farmerName: string;
  farmName?: string;
  farmerPhone?: string;
  contactDetails?: string;
  deliveryAvailable?: string;
  name: string;
  category: string;
  description: string;
  price: number;
  unit: string;
  stock: number;
  location: string;
  imageUrl?: string;
  images?: string[];
  isOrganic?: boolean;
  available?: boolean;
  ratingAvg?: number;
  ratingCount?: number;
  createdAt?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  unit: string;
  qty: number;
  subtotal: number;
  imageUrl?: string;
}

export type OrderStatus =
  | 'Order Received'
  | 'Order Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Pending'
  | 'Accepted';

export interface Order {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  farmerId: string;
  farmerName: string;
  farmName?: string;
  items: OrderItem[];
  totalAmount: number;
  deliveryAddress: Address;
  paymentMethod: string;
  paymentModeLabel: string;
  paymentStatus: string;
  status: OrderStatus;
  deliveryPerson?: string;
  estimatedDelivery?: string;
  timeline: Array<{ status: string; note: string; updatedBy: string; at: string }>;
  createdAt: string;
}

export interface Equipment {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerPhone?: string;
  ownerContact?: string;
  name: string;
  category: string;
  description: string;
  pricePerDay: number;
  priceUnit?: 'Daily' | 'Hourly';
  location: string;
  condition: string;
  rentalTerms?: string;
  imageUrl?: string;
  available: boolean;
  ratingAvg?: number;
  ratingCount?: number;
}

export interface RentalBooking {
  id: string;
  bookingCode: string;
  equipmentId: string;
  equipmentName: string;
  ownerId: string;
  ownerName: string;
  renterId: string;
  renterName: string;
  renterPhone?: string;
  startDate: string;
  endDate: string;
  days: number;
  hours?: number;
  priceUnit?: 'Daily' | 'Hourly';
  pricePerDay: number;
  totalCost: number;
  purpose?: string;
  status: 'Pending' | 'Confirmed' | 'Rejected' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface CommunityGarden {
  id: string;
  creatorId: string;
  creatorName: string;
  name: string;
  type: string;
  description: string;
  location: string;
  lat: number;
  lng: number;
  imageUrl?: string;
  tips: string[];
  members: Array<{ userId: string; name: string; role: string; joinedAt: string }>;
  pendingRequests: Array<{ userId: string; name: string; note: string; requestedAt: string }>;
  updates: Array<{ authorId: string; authorName: string; content: string; createdAt: string }>;
}

export interface SeedListing {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerPhone?: string;
  name: string;
  category: string;
  quantity: string;
  description: string;
  location: string;
  exchangePreference: string;
  imageUrl?: string;
  available: boolean;
}

export interface SeedExchange {
  id: string;
  seedId: string;
  seedName: string;
  ownerId: string;
  ownerName: string;
  requesterId: string;
  requesterName: string;
  offeredSeed: string;
  offeredQuantity: string;
  message?: string;
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}
