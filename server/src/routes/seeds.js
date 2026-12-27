import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = Router();

const CATEGORIES = [
  'Vegetable Seeds',
  'Fruit Seeds',
  'Flower Seeds',
  'Traditional Seeds',
  'Organic Seeds',
  'Saplings',
];

const seedSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.enum(CATEGORIES),
  quantity: z.string().min(1).max(80),
  description: z.string().max(1000).optional().default(''),
  location: z.string().min(2).max(120),
  exchangePreference: z.string().min(2).max(300),
  imageUrl: z.string().max(500).optional().default(''),
  available: z.coerce.boolean().optional().default(true),
});

const exchangeSchema = z.object({
  offeredSeed: z.string().min(2).max(120),
  offeredQuantity: z.string().min(1).max(60),
  message: z.string().max(400).optional().default(''),
});

router.get('/meta/categories', (_req, res) => res.json({ categories: CATEGORIES }));

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { search = '', category = '', location = '' } = req.query;
    let items = await db.list('seedListings');
    if (search) {
      const q = String(search).toLowerCase();
      items = items.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q) ||
          s.exchangePreference?.toLowerCase().includes(q)
      );
    }
    if (category && category !== 'All') {
      items = items.filter((s) => s.category === category);
    }
    if (location) {
      const loc = String(location).toLowerCase();
      items = items.filter((s) => s.location?.toLowerCase().includes(loc));
    }
    res.json({ seeds: items });
  })
);

router.post(
  '/',
  requireAuth,
  validate(seedSchema),
  asyncHandler(async (req, res) => {
    const seed = await db.insert('seedListings', {
      ...req.body,
      ownerId: req.user.id,
      ownerName: req.user.name,
      ownerPhone: req.user.phone || '',
    });
    await db.logActivity(req.user.id, req.user.name, 'SEED_LIST', `Listed ${seed.name}`);
    res.status(201).json({ seed });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seed = await db.findById('seedListings', req.params.id);
    if (!seed) return res.status(404).json({ error: 'Seed listing not found.' });
    if (seed.ownerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You can only remove your own seed listings.' });
    }
    await db.remove('seedListings', seed.id);
    res.json({ deleted: true });
  })
);

router.get(
  '/exchanges/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const incoming = await db.list('seedExchanges', { ownerId: req.user.id });
    const outgoing = await db.list('seedExchanges', { requesterId: req.user.id });
    res.json({ incoming, outgoing });
  })
);

router.post(
  '/:id/request',
  requireAuth,
  validate(exchangeSchema),
  asyncHandler(async (req, res) => {
    const seed = await db.findById('seedListings', req.params.id);
    if (!seed) return res.status(404).json({ error: 'Seed listing not found.' });
    if (seed.ownerId === req.user.id) {
      return res.status(400).json({ error: 'You cannot send an exchange request for your own seed.' });
    }
    if (!seed.available) {
      return res.status(400).json({ error: 'This seed listing is no longer available.' });
    }
    const exchange = await db.insert('seedExchanges', {
      seedId: seed.id,
      seedName: seed.name,
      ownerId: seed.ownerId,
      ownerName: seed.ownerName,
      requesterId: req.user.id,
      requesterName: req.user.name,
      offeredSeed: req.body.offeredSeed.trim(),
      offeredQuantity: req.body.offeredQuantity.trim(),
      message: req.body.message.trim(),
      status: 'Pending',
    });
    await db.notify(
      seed.ownerId,
      'seed',
      'New Seed Exchange Request',
      `${req.user.name} offered ${exchange.offeredSeed} for your ${seed.name}.`,
      '/seed-exchange'
    );
    res.status(201).json({ exchange });
  })
);

router.put(
  '/exchanges/:exchangeId/status',
  requireAuth,
  validate(z.object({ status: z.enum(['Accepted', 'Rejected', 'Completed', 'Cancelled']) })),
  asyncHandler(async (req, res) => {
    const ex = await db.findById('seedExchanges', req.params.exchangeId);
    if (!ex) return res.status(404).json({ error: 'Exchange request not found.' });
    const isOwner = ex.ownerId === req.user.id || req.user.role === 'admin';
    const isRequester = ex.requesterId === req.user.id;
    const status = req.body.status;

    if (['Accepted', 'Rejected'].includes(status) && !isOwner) {
      return res.status(403).json({ error: 'Only the seed owner can accept or reject.' });
    }
    if (status === 'Cancelled' && !isRequester && !isOwner) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    if (status === 'Completed' && !isOwner && !isRequester) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    const updated = await db.update('seedExchanges', ex.id, { status });
    const target = isOwner ? ex.requesterId : ex.ownerId;
    await db.notify(
      target,
      'seed',
      `Seed Exchange ${status}`,
      `Exchange for ${ex.seedName} is now ${status}.`,
      '/seed-exchange'
    );
    res.json({ exchange: updated });
  })
);

export default router;
