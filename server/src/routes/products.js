import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { isAdminUser, optionalAuth, requireAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = Router();

const CATEGORIES = [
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

const productSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.enum(CATEGORIES),
  description: z.string().max(1200).optional().default(''),
  price: z.coerce.number().positive().max(1000000),
  unit: z.string().min(1).max(30).optional().default('kg'),
  stock: z.coerce.number().min(0).max(1000000),
  location: z.string().min(2).max(140),
  farmName: z.string().max(140).optional().default(''),
  deliveryAvailable: z.string().max(140).optional().default('Home Delivery & Farm Pickup'),
  contactDetails: z.string().max(120).optional().default(''),
  imageUrl: z.string().max(500).optional().default(''),
  images: z.array(z.string().max(500)).optional().default([]),
  isOrganic: z.coerce.boolean().optional().default(false),
  available: z.coerce.boolean().optional().default(true),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(2).max(500),
});

router.get('/meta/categories', (_req, res) => {
  res.json({ categories: CATEGORIES });
});

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const {
      search = '',
      category = '',
      location = '',
      minPrice,
      maxPrice,
      organic,
      sort = 'newest',
      farmerId,
      includeUnavailable,
    } = req.query;

    let items = await db.list('products', { isActive: true });

    if (includeUnavailable !== 'true') {
      items = items.filter((p) => p.available !== false);
    }

    if (search) {
      const q = String(search).toLowerCase();
      items = items.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.farmerName?.toLowerCase().includes(q) ||
          p.farmName?.toLowerCase().includes(q)
      );
    }
    if (category && category !== 'All') {
      items = items.filter((p) => p.category === category);
    }
    if (location) {
      const loc = String(location).toLowerCase();
      items = items.filter((p) => p.location?.toLowerCase().includes(loc));
    }
    if (farmerId) {
      items = items.filter((p) => p.farmerId === farmerId);
    }
    if (minPrice !== undefined && minPrice !== '') {
      items = items.filter((p) => p.price >= Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      items = items.filter((p) => p.price <= Number(maxPrice));
    }
    if (organic === 'true') {
      items = items.filter((p) => p.isOrganic);
    }

    if (sort === 'price_asc') items.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') items.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') items.sort((a, b) => (b.ratingAvg || 0) - (a.ratingAvg || 0));
    else items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    res.json({ products: items });
  })
);

// Any logged-in multi-role user can view ONLY their own listed products (admin sees all)
router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = isAdminUser(req.user) && req.query.all === 'true' ? {} : { farmerId: req.user.id };
    const products = await db.list('products', query);
    res.json({ products });
  })
);

router.get(
  '/wishlist/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await db.findById('users', req.user.id);
    const ids = user?.wishlist || [];
    const all = await db.list('products', { isActive: true });
    const products = all.filter((p) => ids.includes(p.id));
    res.json({ wishlistIds: ids, products });
  })
);

router.post(
  '/:id/wishlist',
  requireAuth,
  asyncHandler(async (req, res) => {
    const product = await db.findById('products', req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    const user = await db.findById('users', req.user.id);
    const list = new Set(user.wishlist || []);
    let saved;
    if (list.has(product.id)) {
      list.delete(product.id);
      saved = false;
    } else {
      list.add(product.id);
      saved = true;
    }
    const wishlist = [...list];
    await db.update('users', req.user.id, { wishlist });
    res.json({ saved, wishlist });
  })
);

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const product = await db.findById('products', req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    const reviews = await db.list('reviews', { targetType: 'product', targetId: product.id });
    res.json({ product, reviews });
  })
);

// Any authenticated user can list products (multi-role support!)
router.post(
  '/',
  requireAuth,
  validate(productSchema),
  asyncHandler(async (req, res) => {
    const resolvedFarmName = req.body.farmName?.trim() || req.user.farmName || req.user.name;
    const resolvedContact = req.body.contactDetails?.trim() || req.user.phone || '';
    const primaryImg = req.body.imageUrl || req.body.images?.[0] || '';
    const images = req.body.images?.length ? req.body.images : primaryImg ? [primaryImg] : [];

    const product = await db.insert('products', {
      ...req.body,
      farmName: resolvedFarmName,
      farmerId: req.user.id,
      farmerName: req.user.name,
      farmerPhone: resolvedContact,
      contactDetails: resolvedContact,
      imageUrl: primaryImg,
      images,
      available: req.body.available !== false,
      ratingAvg: 0,
      ratingCount: 0,
      isActive: true,
    });

    // Ensure seller role badge is gently recorded if user lists a product
    const userRoles = new Set(req.user.roles || [req.user.role]);
    if (!userRoles.has('farmer') && !isAdminUser(req.user)) {
      userRoles.add('farmer');
      await db.update('users', req.user.id, { roles: [...userRoles] });
    }

    await db.logActivity(req.user.id, req.user.name, 'PRODUCT_CREATE', `Listed ${product.name}`);
    res.status(201).json({ product });
  })
);

router.put(
  '/:id',
  requireAuth,
  validate(productSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await db.findById('products', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    if (!isAdminUser(req.user) && existing.farmerId !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own products.' });
    }
    const patch = { ...req.body };
    if (patch.contactDetails) patch.farmerPhone = patch.contactDetails;
    if (patch.imageUrl && (!patch.images || !patch.images.length)) {
      patch.images = [patch.imageUrl];
    }
    const updated = await db.update('products', existing.id, patch);
    await db.logActivity(req.user.id, req.user.name, 'PRODUCT_UPDATE', `Updated ${updated.name}`);
    res.json({ product: updated });
  })
);

router.put(
  '/:id/toggle-availability',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await db.findById('products', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    if (!isAdminUser(req.user) && existing.farmerId !== req.user.id) {
      return res.status(403).json({ error: 'You can only update your own products.' });
    }
    const updated = await db.update('products', existing.id, {
      available: existing.available === false ? true : false,
    });
    res.json({ product: updated });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await db.findById('products', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    if (!isAdminUser(req.user) && existing.farmerId !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own products.' });
    }
    await db.remove('products', existing.id);
    await db.logActivity(req.user.id, req.user.name, 'PRODUCT_DELETE', `Removed ${existing.name}`);
    res.json({ deleted: true });
  })
);

router.post(
  '/:id/reviews',
  requireAuth,
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const product = await db.findById('products', req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    const review = await db.insert('reviews', {
      targetType: 'product',
      targetId: product.id,
      userId: req.user.id,
      userName: req.user.name,
      rating: req.body.rating,
      comment: req.body.comment.trim(),
    });
    const reviews = await db.list('reviews', { targetType: 'product', targetId: product.id });
    const avg = Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1));
    await db.update('products', product.id, { ratingAvg: avg, ratingCount: reviews.length });
    await db.notify(product.farmerId, 'review', 'New Product Review', `${req.user.name} rated ${product.name} ${req.body.rating}/5.`, '/my-sales');
    res.status(201).json({ review, ratingAvg: avg, ratingCount: reviews.length });
  })
);

export default router;
