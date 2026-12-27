import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { optionalAuth, requireAuth, requireRole, sanitizeUser } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = Router();

// ===== FARMER COMMUNITY FORUM =====
router.get(
  '/forum',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { search = '', category = '' } = req.query;
    let posts = await db.list('forumPosts');
    if (search) {
      const q = String(search).toLowerCase();
      posts = posts.filter((p) => `${p.title} ${p.content} ${p.authorName}`.toLowerCase().includes(q));
    }
    if (category && category !== 'All') {
      posts = posts.filter((p) => p.category === category);
    }
    res.json({ posts });
  })
);

router.post(
  '/forum',
  requireAuth,
  validate(
    z.object({
      title: z.string().min(4).max(160),
      category: z.string().min(2).max(50).default('General Farming'),
      content: z.string().min(8).max(2000),
      imageUrl: z.string().max(500).optional().default(''),
    })
  ),
  asyncHandler(async (req, res) => {
    const post = await db.insert('forumPosts', {
      ...req.body,
      authorId: req.user.id,
      authorName: req.user.name,
      authorRole: req.user.role,
      likes: [],
      comments: [],
      reports: [],
    });
    res.status(201).json({ post });
  })
);

router.post(
  '/forum/:id/like',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await db.findById('forumPosts', req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const likes = new Set(post.likes || []);
    if (likes.has(req.user.id)) likes.delete(req.user.id);
    else likes.add(req.user.id);
    const updated = await db.update('forumPosts', post.id, { likes: [...likes] });
    res.json({ post: updated });
  })
);

router.post(
  '/forum/:id/comment',
  requireAuth,
  validate(z.object({ content: z.string().min(2).max(800) })),
  asyncHandler(async (req, res) => {
    const post = await db.findById('forumPosts', req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const comments = [
      ...(post.comments || []),
      {
        id: `cmt-${Date.now()}`,
        authorId: req.user.id,
        authorName: req.user.name,
        authorRole: req.user.role,
        content: req.body.content.trim(),
        createdAt: new Date().toISOString(),
      },
    ];
    const updated = await db.update('forumPosts', post.id, { comments });
    if (post.authorId !== req.user.id) {
      await db.notify(post.authorId, 'forum', 'New Forum Reply', `${req.user.name} replied to "${post.title}".`, '/forum');
    }
    res.status(201).json({ post: updated });
  })
);

router.post(
  '/forum/:id/report',
  requireAuth,
  validate(z.object({ reason: z.string().min(4).max(300) })),
  asyncHandler(async (req, res) => {
    const post = await db.findById('forumPosts', req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    await db.insert('reports', {
      reporterId: req.user.id,
      reporterName: req.user.name,
      targetType: 'forum_post',
      targetId: post.id,
      reason: req.body.reason.trim(),
      status: 'Open',
    });
    res.status(201).json({ message: 'Report submitted to administrators for review.' });
  })
);

// General platform report/complaint
router.post(
  '/reports',
  requireAuth,
  validate(
    z.object({
      targetType: z.string().min(2).max(40),
      targetId: z.string().max(100).optional().default(''),
      reason: z.string().min(5).max(500),
    })
  ),
  asyncHandler(async (req, res) => {
    const report = await db.insert('reports', {
      reporterId: req.user.id,
      reporterName: req.user.name,
      ...req.body,
      status: 'Open',
    });
    res.status(201).json({ report });
  })
);

// ===== GOVERNMENT SCHEMES & ANNOUNCEMENTS =====
router.get(
  '/schemes',
  asyncHandler(async (_req, res) => {
    const schemes = await db.list('schemes');
    const announcements = await db.list('announcements', {}, { limit: 10 });
    res.json({ schemes, announcements });
  })
);

// ===== NOTIFICATIONS & IN-APP MESSAGING =====
router.get(
  '/notifications',
  requireAuth,
  asyncHandler(async (req, res) => {
    const notifications = await db.list('notifications', { userId: req.user.id }, { limit: 50 });
    const unreadCount = notifications.filter((n) => !n.read).length;
    res.json({ notifications, unreadCount });
  })
);

router.put(
  '/notifications/:id/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    const n = await db.findById('notifications', req.params.id);
    if (!n || n.userId !== req.user.id) return res.status(404).json({ error: 'Notification not found.' });
    const updated = await db.update('notifications', n.id, { read: true });
    res.json({ notification: updated });
  })
);

router.put(
  '/notifications/read-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    const notifications = await db.list('notifications', { userId: req.user.id, read: false });
    for (const n of notifications) {
      await db.update('notifications', n.id, { read: true });
    }
    res.json({ updated: notifications.length });
  })
);

router.get(
  '/messages',
  requireAuth,
  asyncHandler(async (req, res) => {
    const all = await db.list('messages');
    const mine = all.filter((m) => m.senderId === req.user.id || m.recipientId === req.user.id);
    res.json({ messages: mine.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))) });
  })
);

router.post(
  '/messages',
  requireAuth,
  validate(z.object({ recipientId: z.string().min(1), text: z.string().min(1).max(1000) })),
  asyncHandler(async (req, res) => {
    const recipient = await db.findById('users', req.body.recipientId);
    if (!recipient) return res.status(404).json({ error: 'Recipient not found.' });
    const msg = await db.insert('messages', {
      senderId: req.user.id,
      senderName: req.user.name,
      recipientId: recipient.id,
      recipientName: recipient.name,
      text: req.body.text.trim(),
      read: false,
    });
    await db.notify(recipient.id, 'message', `Message from ${req.user.name}`, req.body.text.slice(0, 80), '/dashboard');
    res.status(201).json({ message: msg });
  })
);

// ===== SMART ANALYTICS =====
router.get(
  '/analytics/farmer',
  requireAuth,
  requireRole('farmer', 'equipment_owner', 'admin'),
  asyncHandler(async (req, res) => {
    const isAdmin = req.user.role === 'admin';
    const [products, orders, equipment, rentals] = await Promise.all([
      db.list('products', isAdmin ? {} : { farmerId: req.user.id }),
      db.list('orders', isAdmin ? {} : { farmerId: req.user.id }),
      db.list('equipment', isAdmin ? {} : { ownerId: req.user.id }),
      db.list('rentalBookings', isAdmin ? {} : { ownerId: req.user.id }),
    ]);

    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const pendingOrders = orders.filter((o) => ['Pending', 'Accepted', 'Packed', 'Shipped', 'Out for Delivery'].includes(o.status)).length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const totalSales = activeOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const rentalIncome = rentals
      .filter((r) => ['Confirmed', 'Completed'].includes(r.status))
      .reduce((s, r) => s + Number(r.totalCost || 0), 0);

    // Revenue by category
    const categorySales = {};
    const productMap = new Map(products.map((p) => [p.id, p]));
    for (const o of activeOrders) {
      for (const it of o.items || []) {
        const cat = productMap.get(it.productId)?.category || 'Other';
        categorySales[cat] = (categorySales[cat] || 0) + Number(it.subtotal || 0);
      }
    }

    // Monthly revenue breakdown (last 6 buckets from actual orders)
    const monthly = {};
    for (const o of activeOrders) {
      const m = (o.createdAt || '').slice(0, 7) || '2026-12';
      monthly[m] = (monthly[m] || 0) + Number(o.totalAmount || 0);
    }

    res.json({
      stats: {
        totalProducts: products.length,
        inStockProducts: products.filter((p) => p.stock > 0).length,
        totalOrders: orders.length,
        pendingOrders,
        completedOrders,
        totalSales,
        totalEquipment: equipment.length,
        rentalRequests: rentals.filter((r) => r.status === 'Pending').length,
        rentalIncome,
      },
      categoryChart: Object.entries(categorySales).map(([name, value]) => ({ name, value })),
      revenueChart: Object.entries(monthly).map(([month, sales]) => ({ month, sales })),
    });
  })
);

// ===== ADMIN DASHBOARD =====
router.get(
  '/admin/overview',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const [users, products, orders, equipment, rentals, gardens, seeds, exchanges, forumPosts, reports, reviews] =
      await Promise.all([
        db.list('users'),
        db.list('products'),
        db.list('orders'),
        db.list('equipment'),
        db.list('rentalBookings'),
        db.list('gardens'),
        db.list('seedListings'),
        db.list('seedExchanges'),
        db.list('forumPosts'),
        db.list('reports'),
        db.list('reviews'),
      ]);

    const roleCounts = users.reduce((acc, u) => {
      acc[u.role] = (acc[u.role] || 0) + 1;
      return acc;
    }, {});

    const catCounts = products.reduce((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + 1;
      return acc;
    }, {});

    res.json({
      stats: {
        totalUsers: users.length,
        totalFarmers: roleCounts.farmer || 0,
        totalCustomers: roleCounts.customer || 0,
        totalOwners: roleCounts.equipment_owner || 0,
        totalGardeners: roleCounts.gardener || 0,
        totalProducts: products.length,
        totalOrders: orders.length,
        totalEquipment: equipment.length,
        totalRentals: rentals.length,
        totalGardens: gardens.length,
        totalSeedListings: seeds.length,
        totalSeedExchanges: exchanges.length,
        totalForumPosts: forumPosts.length,
        openReports: reports.filter((r) => r.status === 'Open').length,
        grossMarketplaceValue: orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + Number(o.totalAmount || 0), 0),
      },
      roleChart: Object.entries(roleCounts).map(([role, count]) => ({ role, count })),
      categoryChart: Object.entries(catCounts).map(([name, value]) => ({ name, value })),
      users: users.map(sanitizeUser),
      products,
      orders,
      rentals,
      reports,
      forumPosts,
      reviews,
    });
  })
);

router.put(
  '/admin/users/:id/toggle',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const user = await db.findById('users', req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.id === req.user.id) return res.status(400).json({ error: 'Cannot suspend your own admin account.' });
    const updated = await db.update('users', user.id, { isActive: !user.isActive });
    res.json({ user: sanitizeUser(updated) });
  })
);

router.put(
  '/admin/reports/:id',
  requireAuth,
  requireRole('admin'),
  validate(z.object({ status: z.enum(['Open', 'Reviewed', 'Resolved']) })),
  asyncHandler(async (req, res) => {
    const updated = await db.update('reports', req.params.id, { status: req.body.status });
    if (!updated) return res.status(404).json({ error: 'Report not found.' });
    res.json({ report: updated });
  })
);

router.delete(
  '/admin/forum/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    await db.remove('forumPosts', req.params.id);
    res.json({ deleted: true });
  })
);

router.post(
  '/admin/announcements',
  requireAuth,
  requireRole('admin'),
  validate(z.object({ title: z.string().min(3).max(120), message: z.string().min(5).max(500), severity: z.enum(['info', 'warning']).default('info') })),
  asyncHandler(async (req, res) => {
    const announcement = await db.insert('announcements', { ...req.body, createdBy: req.user.id });
    res.status(201).json({ announcement });
  })
);

export default router;
