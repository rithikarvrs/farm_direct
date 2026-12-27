import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = Router();

const gardenSchema = z.object({
  name: z.string().min(3).max(120),
  type: z.enum(['Terrace Garden', 'Community Plot', 'School Garden', 'Urban Farm']).default('Community Plot'),
  description: z.string().max(1000).optional().default(''),
  location: z.string().min(2).max(140),
  lat: z.coerce.number().min(-90).max(90).optional().default(11.0168),
  lng: z.coerce.number().min(-180).max(180).optional().default(76.9558),
  imageUrl: z.string().max(500).optional().default(''),
  tips: z.array(z.string().max(300)).optional().default([]),
});

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { search = '', location = '', type = '' } = req.query;
    let items = await db.list('gardens');
    if (search) {
      const q = String(search).toLowerCase();
      items = items.filter(
        (g) => g.name?.toLowerCase().includes(q) || g.description?.toLowerCase().includes(q)
      );
    }
    if (location) {
      const loc = String(location).toLowerCase();
      items = items.filter((g) => g.location?.toLowerCase().includes(loc));
    }
    if (type && type !== 'All') {
      items = items.filter((g) => g.type === type);
    }
    res.json({ gardens: items });
  })
);

router.post(
  '/',
  requireAuth,
  validate(gardenSchema),
  asyncHandler(async (req, res) => {
    const garden = await db.insert('gardens', {
      ...req.body,
      creatorId: req.user.id,
      creatorName: req.user.name,
      members: [
        { userId: req.user.id, name: req.user.name, role: 'Coordinator', joinedAt: new Date().toISOString() },
      ],
      pendingRequests: [],
      updates: [],
    });
    await db.logActivity(req.user.id, req.user.name, 'GARDEN_CREATE', `Created ${garden.name}`);
    res.status(201).json({ garden });
  })
);

router.post(
  '/:id/join',
  requireAuth,
  validate(z.object({ note: z.string().max(300).optional().default('') })),
  asyncHandler(async (req, res) => {
    const garden = await db.findById('gardens', req.params.id);
    if (!garden) return res.status(404).json({ error: 'Community garden not found.' });
    if ((garden.members || []).some((m) => m.userId === req.user.id)) {
      return res.status(400).json({ error: 'You are already a member of this garden.' });
    }
    if ((garden.pendingRequests || []).some((r) => r.userId === req.user.id)) {
      return res.status(400).json({ error: 'You already have a pending join request.' });
    }
    const pendingRequests = [
      ...(garden.pendingRequests || []),
      {
        userId: req.user.id,
        name: req.user.name,
        note: req.body.note,
        requestedAt: new Date().toISOString(),
      },
    ];
    const updated = await db.update('gardens', garden.id, { pendingRequests });
    await db.notify(
      garden.creatorId,
      'community',
      'New Garden Membership Request',
      `${req.user.name} requested to join ${garden.name}.`,
      '/community-garden'
    );
    res.json({ garden: updated });
  })
);

router.put(
  '/:id/requests/:userId',
  requireAuth,
  validate(z.object({ decision: z.enum(['approve', 'reject']) })),
  asyncHandler(async (req, res) => {
    const garden = await db.findById('gardens', req.params.id);
    if (!garden) return res.status(404).json({ error: 'Community garden not found.' });
    if (garden.creatorId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the garden coordinator can manage requests.' });
    }
    const reqEntry = (garden.pendingRequests || []).find((r) => r.userId === req.params.userId);
    if (!reqEntry) return res.status(404).json({ error: 'Join request not found.' });

    const pendingRequests = (garden.pendingRequests || []).filter((r) => r.userId !== req.params.userId);
    const members = [...(garden.members || [])];
    if (req.body.decision === 'approve') {
      members.push({
        userId: reqEntry.userId,
        name: reqEntry.name,
        role: 'Member',
        joinedAt: new Date().toISOString(),
      });
    }
    const updated = await db.update('gardens', garden.id, { pendingRequests, members });
    await db.notify(
      reqEntry.userId,
      'community',
      `Garden Request ${req.body.decision === 'approve' ? 'Approved' : 'Declined'}`,
      `Your request to join ${garden.name} was ${req.body.decision === 'approve' ? 'approved' : 'declined'}.`,
      '/community-garden'
    );
    res.json({ garden: updated });
  })
);

router.post(
  '/:id/updates',
  requireAuth,
  validate(z.object({ content: z.string().min(2).max(600) })),
  asyncHandler(async (req, res) => {
    const garden = await db.findById('gardens', req.params.id);
    if (!garden) return res.status(404).json({ error: 'Community garden not found.' });
    const updates = [
      {
        authorId: req.user.id,
        authorName: req.user.name,
        content: req.body.content.trim(),
        createdAt: new Date().toISOString(),
      },
      ...(garden.updates || []),
    ];
    const updated = await db.update('gardens', garden.id, { updates });
    res.status(201).json({ garden: updated });
  })
);

router.post(
  '/:id/tips',
  requireAuth,
  validate(z.object({ tip: z.string().min(4).max(300) })),
  asyncHandler(async (req, res) => {
    const garden = await db.findById('gardens', req.params.id);
    if (!garden) return res.status(404).json({ error: 'Community garden not found.' });
    const tips = [...(garden.tips || []), req.body.tip.trim()];
    const updated = await db.update('gardens', garden.id, { tips });
    res.status(201).json({ garden: updated });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const garden = await db.findById('gardens', req.params.id);
    if (!garden) return res.status(404).json({ error: 'Community garden not found.' });
    if (garden.creatorId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not allowed to delete this garden.' });
    }
    await db.remove('gardens', garden.id);
    res.json({ deleted: true });
  })
);

export default router;
