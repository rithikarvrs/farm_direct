import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { isAdminUser, requireAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = Router();

export const ORDER_STATUSES = [
  'Order Received',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  // Legacy statuses kept for compatibility with existing FarmDirect/seed orders
  'Pending',
  'Accepted',
];

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.coerce.number().int().positive().max(10000),
      })
    )
    .min(1),
  deliveryAddress: z.object({
    name: z.string().min(2).max(100),
    phone: z.string().min(6).max(20),
    street: z.string().min(3).max(200),
    district: z.string().max(80).optional().default(''),
    city: z.string().max(80).optional().default(''),
    state: z.string().max(80).optional().default(''),
    pincode: z.string().max(12).optional().default(''),
  }),
  paymentMethod: z.enum(['COD', 'UPI_DEMO', 'CARD_DEMO']).default('COD'),
  clearCart: z.boolean().optional().default(true),
});

const statusUpdateSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().max(300).optional().default(''),
  deliveryPerson: z.string().max(100).optional(),
  estimatedDelivery: z.string().max(100).optional(),
});

function filterSellerOrders(orders, filter) {
  if (!filter || filter === 'all') return orders;
  const f = String(filter).toLowerCase();
  if (f === 'new') return orders.filter((o) => ['Order Received', 'Pending'].includes(o.status));
  if (f === 'processing') return orders.filter((o) => ['Order Confirmed', 'Accepted', 'Processing', 'Packed'].includes(o.status));
  if (f === 'shipped') return orders.filter((o) => ['Shipped', 'Out for Delivery'].includes(o.status));
  if (f === 'delivered') return orders.filter((o) => o.status === 'Delivered');
  if (f === 'cancelled') return orders.filter((o) => o.status === 'Cancelled');
  return orders;
}

router.post(
  '/',
  requireAuth,
  validate(createOrderSchema),
  asyncHandler(async (req, res) => {
    const { items, deliveryAddress, paymentMethod, clearCart } = req.body;

    // Validate all products & stock BEFORE deducting
    const resolved = [];
    for (const line of items) {
      const product = await db.findById('products', line.productId);
      if (!product || product.isActive === false || product.available === false) {
        return res.status(404).json({ error: `Product not available (${line.productId}).` });
      }
      if (product.stock < line.qty) {
        return res.status(400).json({
          error: `Insufficient stock for "${product.name}". Available: ${product.stock} ${product.unit}.`,
        });
      }
      resolved.push({ product, qty: line.qty });
    }

    // Group by seller/farmer (multi-seller order splitting!)
    const byFarmer = new Map();
    for (const { product, qty } of resolved) {
      if (!byFarmer.has(product.farmerId)) {
        byFarmer.set(product.farmerId, {
          farmerName: product.farmerName,
          farmName: product.farmName || product.farmerName,
          lines: [],
        });
      }
      byFarmer.get(product.farmerId).lines.push({ product, qty });
    }

    // Deduct stock atomically
    for (const { product, qty } of resolved) {
      const nextStock = Math.max(0, product.stock - qty);
      await db.update('products', product.id, {
        stock: nextStock,
        available: nextStock > 0 ? product.available !== false : false,
      });
    }

    const existingCount = await db.count('orders');
    const createdOrders = [];
    let offset = 1;
    const normalizedAddress = {
      ...deliveryAddress,
      city: deliveryAddress.city || deliveryAddress.district || '',
      district: deliveryAddress.district || deliveryAddress.city || '',
    };

    for (const [farmerId, group] of byFarmer.entries()) {
      const orderItems = group.lines.map(({ product, qty }) => ({
        productId: product.id,
        name: product.name,
        price: product.price,
        unit: product.unit,
        qty,
        subtotal: product.price * qty,
        imageUrl: product.imageUrl,
      }));
      const totalAmount = orderItems.reduce((s, it) => s + it.subtotal, 0);
      const orderCode = `UH-ORD-${1000 + existingCount + offset++}`;

      const order = await db.insert('orders', {
        orderCode,
        customerId: req.user.id,
        customerName: normalizedAddress.name,
        customerPhone: normalizedAddress.phone,
        farmerId,
        farmerName: group.farmerName,
        farmName: group.farmName,
        items: orderItems,
        totalAmount,
        deliveryAddress: normalizedAddress,
        paymentMethod,
        paymentModeLabel:
          paymentMethod === 'COD'
            ? 'Cash on Delivery (Demo Order)'
            : 'Demo Payment Mode — No real money charged',
        paymentStatus: paymentMethod === 'COD' ? 'cod_due' : 'demo_paid',
        status: 'Order Received',
        deliveryPerson: '',
        estimatedDelivery: 'Estimated 2–4 days',
        timeline: [
          {
            status: 'Order Received',
            note: `Order placed via ${paymentMethod === 'COD' ? 'COD' : 'Demo Payment Mode'}`,
            updatedBy: req.user.name,
            at: new Date().toISOString(),
          },
        ],
      });

      createdOrders.push(order);

      // Notify the seller immediately!
      await db.notify(
        farmerId,
        'order',
        `New Order Received (${orderCode})`,
        `${normalizedAddress.name} ordered ${orderItems.map((i) => `${i.name} ×${i.qty}`).join(', ')} — ₹${totalAmount}.`,
        '/my-sales'
      );
    }

    // Clear DB cart if requested (full cart checkout)
    if (clearCart) {
      await db.update('users', req.user.id, { cart: [] });
    }

    // Save address on user profile
    await db.update('users', req.user.id, { address: normalizedAddress });
    await db.logActivity(
      req.user.id,
      req.user.name,
      'ORDER_PLACE',
      `Placed ${createdOrders.length} order(s): ${createdOrders.map((o) => o.orderCode).join(', ')}`
    );

    res.status(201).json({ orders: createdOrders });
  })
);

// Customer's own purchases (strictly scoped to req.user.id)
router.get(
  '/my-orders',
  requireAuth,
  asyncHandler(async (req, res) => {
    const orders = await db.list('orders', { customerId: req.user.id });
    res.json({ orders });
  })
);

// Seller's own received orders (ANY multi-role user who sells products!)
async function handleSellerOrders(req, res) {
  const showAll = isAdminUser(req.user) && req.query.all === 'true';
  const query = showAll ? {} : { farmerId: req.user.id };
  const all = await db.list('orders', query);
  const orders = filterSellerOrders(all, req.query.filter);
  res.json({
    orders,
    counts: {
      all: all.length,
      new: filterSellerOrders(all, 'new').length,
      processing: filterSellerOrders(all, 'processing').length,
      shipped: filterSellerOrders(all, 'shipped').length,
      delivered: filterSellerOrders(all, 'delivered').length,
      cancelled: filterSellerOrders(all, 'cancelled').length,
    },
  });
}

router.get('/farmer-orders', requireAuth, asyncHandler(handleSellerOrders));
router.get('/my-sales', requireAuth, asyncHandler(handleSellerOrders));

// Unified personalized dashboard stats for ANY multi-role user
router.get(
  '/dashboard-stats',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [products, sales, purchases, equipment, ownerBookings, renterBookings, userDoc, notifs] =
      await Promise.all([
        db.list('products', { farmerId: req.user.id }),
        db.list('orders', { farmerId: req.user.id }),
        db.list('orders', { customerId: req.user.id }),
        db.list('equipment', { ownerId: req.user.id }),
        db.list('rentalBookings', { ownerId: req.user.id }),
        db.list('rentalBookings', { renterId: req.user.id }),
        db.findById('users', req.user.id),
        db.list('notifications', { userId: req.user.id }),
      ]);

    const totalProductsSold = sales
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.items || []).reduce((s, i) => s + Number(i.qty || 0), 0), 0);

    const activeRentalBookings =
      ownerBookings.filter((b) => ['Pending', 'Confirmed'].includes(b.status)).length +
      renterBookings.filter((b) => ['Pending', 'Confirmed'].includes(b.status)).length;

    res.json({
      stats: {
        totalProductsListed: products.length,
        totalProductsSold,
        totalOrdersReceived: sales.length,
        totalPurchases: purchases.length,
        activeEquipmentListings: equipment.filter((e) => e.available !== false).length,
        activeRentalBookings,
        totalSalesRevenue: sales
          .filter((o) => o.status !== 'Cancelled')
          .reduce((s, o) => s + Number(o.totalAmount || 0), 0),
        pendingIncomingOrders: sales.filter((o) => ['Order Received', 'Pending'].includes(o.status)).length,
        pendingEquipmentRequests: ownerBookings.filter((b) => b.status === 'Pending').length,
        cartCount: Array.isArray(userDoc?.cart)
          ? userDoc.cart.reduce((s, i) => s + Number(i.qty || 0), 0)
          : 0,
        wishlistCount: Array.isArray(userDoc?.wishlist) ? userDoc.wishlist.length : 0,
        unreadNotifications: notifs.filter((n) => !n.read).length,
      },
    });
  })
);

router.get(
  '/export/csv',
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = isAdminUser(req.user) && req.query.all === 'true' ? {} : { farmerId: req.user.id };
    const orders = await db.list('orders', query);
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = 'OrderCode,Date,Customer,Phone,Items,TotalINR,PaymentMethod,Status,DeliveryLocation\n';
    const rows = orders
      .map((o) =>
        [
          esc(o.orderCode),
          esc(o.createdAt?.slice(0, 10)),
          esc(o.customerName),
          esc(o.customerPhone),
          esc((o.items || []).map((i) => `${i.name} x${i.qty}`).join('; ')),
          o.totalAmount,
          esc(o.paymentMethod),
          esc(o.status),
          esc([o.deliveryAddress?.district || o.deliveryAddress?.city, o.deliveryAddress?.state].filter(Boolean).join(', ')),
        ].join(',')
      )
      .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="uzhavanhub-sales-report.csv"');
    res.send(header + rows);
  })
);

router.put(
  '/:id/status',
  requireAuth,
  validate(statusUpdateSchema),
  asyncHandler(async (req, res) => {
    const order = await db.findById('orders', req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (!isAdminUser(req.user) && order.farmerId !== req.user.id) {
      return res.status(403).json({ error: 'Only the seller of this order can update its status.' });
    }

    const timeline = [
      ...(order.timeline || []),
      {
        status: req.body.status,
        note: req.body.note || `Status updated to ${req.body.status}`,
        updatedBy: req.user.name,
        at: new Date().toISOString(),
      },
    ];

    // Restore stock if newly cancelled
    if (req.body.status === 'Cancelled' && order.status !== 'Cancelled') {
      for (const it of order.items || []) {
        const prod = await db.findById('products', it.productId);
        if (prod) {
          await db.update('products', prod.id, { stock: prod.stock + it.qty, available: true });
        }
      }
    }

    const patch = {
      status: req.body.status,
      timeline,
    };
    if (req.body.deliveryPerson !== undefined) patch.deliveryPerson = req.body.deliveryPerson;
    if (req.body.estimatedDelivery !== undefined) patch.estimatedDelivery = req.body.estimatedDelivery;

    const updated = await db.update('orders', order.id, patch);

    // Notify customer on every status update
    await db.notify(
      order.customerId,
      'order',
      `Order ${order.orderCode}: ${req.body.status}`,
      req.body.note || `Seller ${req.user.name} updated your order status to "${req.body.status}".`,
      '/dashboard?tab=purchases'
    );
    await db.logActivity(req.user.id, req.user.name, 'ORDER_STATUS', `${order.orderCode} → ${req.body.status}`);
    res.json({ order: updated });
  })
);

router.put(
  '/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await db.findById('orders', req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.customerId !== req.user.id && !isAdminUser(req.user)) {
      return res.status(403).json({ error: 'Not allowed to cancel this order.' });
    }
    if (!['Order Received', 'Order Confirmed', 'Pending', 'Accepted'].includes(order.status)) {
      return res.status(400).json({ error: 'Order can no longer be cancelled after processing/packing.' });
    }
    for (const it of order.items || []) {
      const prod = await db.findById('products', it.productId);
      if (prod) {
        await db.update('products', prod.id, { stock: prod.stock + it.qty, available: true });
      }
    }
    const timeline = [
      ...(order.timeline || []),
      { status: 'Cancelled', note: 'Cancelled by customer', updatedBy: req.user.name, at: new Date().toISOString() },
    ];
    const updated = await db.update('orders', order.id, { status: 'Cancelled', timeline });
    await db.notify(order.farmerId, 'order', `Order ${order.orderCode} Cancelled`, `${req.user.name} cancelled the order.`, '/my-sales');
    res.json({ order: updated });
  })
);

export default router;
