import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { isAdminUser, optionalAuth, requireAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = Router();

const CATEGORIES = [
  'Tractor',
  'Power Tiller',
  'Sprayer',
  'Harvester',
  'Water Pump',
  'Cultivator',
  'Seed Drill',
  'Plough',
  'Agricultural Vehicles',
  'Other Agricultural Equipment',
  'Other Farming Tools',
];

const equipmentSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.enum(CATEGORIES),
  description: z.string().max(1000).optional().default(''),
  pricePerDay: z.coerce.number().positive().max(1000000),
  priceUnit: z.enum(['Daily', 'Hourly']).optional().default('Daily'),
  location: z.string().min(2).max(140),
  condition: z.enum(['Excellent', 'Very Good', 'Good', 'Fair']).optional().default('Good'),
  rentalTerms: z.string().max(600).optional().default(''),
  ownerContact: z.string().max(60).optional().default(''),
  imageUrl: z.string().max(500).optional().default(''),
  available: z.coerce.boolean().optional().default(true),
});

const bookingSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hours: z.coerce.number().int().min(1).max(240).optional(),
  purpose: z.string().max(400).optional().default(''),
  renterPhone: z.string().max(20).optional().default(''),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(2).max(500),
});

function datesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && bStart <= aEnd;
}

function calcDays(start, end) {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Math.floor(ms / 86400000) + 1;
}

router.get('/meta/categories', (_req, res) => {
  res.json({ categories: CATEGORIES });
});

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { search = '', category = '', location = '', maxPrice } = req.query;
    let items = await db.list('equipment');
    if (search) {
      const q = String(search).toLowerCase();
      items = items.filter(
        (e) =>
          e.name?.toLowerCase().includes(q) ||
          e.category?.toLowerCase().includes(q) ||
          e.description?.toLowerCase().includes(q) ||
          e.ownerName?.toLowerCase().includes(q)
      );
    }
    if (category && category !== 'All') {
      items = items.filter((e) => e.category === category);
    }
    if (location) {
      const loc = String(location).toLowerCase();
      items = items.filter((e) => e.location?.toLowerCase().includes(loc));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      items = items.filter((e) => e.pricePerDay <= Number(maxPrice));
    }
    res.json({ equipment: items });
  })
);

// Any logged-in multi-role user can view ONLY their own listed equipment (admin sees all when requested)
router.get(
  '/mine/listings',
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = isAdminUser(req.user) && req.query.all === 'true' ? {} : { ownerId: req.user.id };
    const equipment = await db.list('equipment', query);
    res.json({ equipment });
  })
);

router.get(
  '/bookings/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const asRenter = await db.list('rentalBookings', { renterId: req.user.id });
    const asOwner = await db.list('rentalBookings', { ownerId: req.user.id });
    res.json({ asRenter, asOwner });
  })
);

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const item = await db.findById('equipment', req.params.id);
    if (!item) return res.status(404).json({ error: 'Equipment not found.' });
    const bookings = await db.list('rentalBookings', { equipmentId: item.id, status: 'Confirmed' });
    const reviews = await db.list('reviews', { targetType: 'equipment', targetId: item.id });
    res.json({
      equipment: item,
      bookedDates: bookings.map((b) => ({ startDate: b.startDate, endDate: b.endDate })),
      reviews,
    });
  })
);

// Any authenticated user can list equipment for rent (multi-role support!)
router.post(
  '/',
  requireAuth,
  validate(equipmentSchema),
  asyncHandler(async (req, res) => {
    const contact = req.body.ownerContact?.trim() || req.user.ownerContact || req.user.phone || '';
    const equipment = await db.insert('equipment', {
      ...req.body,
      ownerId: req.user.id,
      ownerName: req.user.ownerName || req.user.businessName || req.user.name,
      ownerPhone: contact,
      ownerContact: contact,
      priceUnit: req.body.priceUnit || 'Daily',
      ratingAvg: 0,
      ratingCount: 0,
    });

    const userRoles = new Set(req.user.roles || [req.user.role]);
    if (!userRoles.has('equipment_owner') && !isAdminUser(req.user)) {
      userRoles.add('equipment_owner');
      await db.update('users', req.user.id, { roles: [...userRoles] });
    }

    await db.logActivity(req.user.id, req.user.name, 'EQUIPMENT_ADD', `Listed ${equipment.name}`);
    res.status(201).json({ equipment });
  })
);

router.put(
  '/:id',
  requireAuth,
  validate(equipmentSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await db.findById('equipment', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Equipment not found.' });
    if (!isAdminUser(req.user) && existing.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own equipment.' });
    }
    const patch = { ...req.body };
    if (patch.ownerContact) patch.ownerPhone = patch.ownerContact;
    const updated = await db.update('equipment', existing.id, patch);
    res.json({ equipment: updated });
  })
);

router.put(
  '/:id/toggle-availability',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await db.findById('equipment', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Equipment not found.' });
    if (!isAdminUser(req.user) && existing.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'You can only update your own equipment.' });
    }
    const updated = await db.update('equipment', existing.id, { available: !existing.available });
    res.json({ equipment: updated });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await db.findById('equipment', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Equipment not found.' });
    if (!isAdminUser(req.user) && existing.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own equipment.' });
    }
    await db.remove('equipment', existing.id);
    res.json({ deleted: true });
  })
);

router.post(
  '/:id/book',
  requireAuth,
  validate(bookingSchema),
  asyncHandler(async (req, res) => {
    const item = await db.findById('equipment', req.params.id);
    if (!item) return res.status(404).json({ error: 'Equipment not found.' });
    if (item.ownerId === req.user.id) {
      return res.status(400).json({ error: 'You cannot book your own equipment.' });
    }
    if (!item.available) {
      return res.status(400).json({ error: 'This equipment is currently marked unavailable.' });
    }

    const { startDate, endDate, hours, purpose, renterPhone } = req.body;
    if (endDate < startDate) {
      return res.status(400).json({ error: 'End date cannot be earlier than start date.' });
    }
    const days = calcDays(startDate, endDate);
    if (days > 60) {
      return res.status(400).json({ error: 'Maximum single rental duration is 60 days.' });
    }

    // Prevent overlapping confirmed bookings!
    const confirmed = await db.list('rentalBookings', { equipmentId: item.id, status: 'Confirmed' });
    const conflict = confirmed.find((b) => datesOverlap(startDate, endDate, b.startDate, b.endDate));
    if (conflict) {
      return res.status(409).json({
        error: `Already booked from ${conflict.startDate} to ${conflict.endDate}. Please choose different dates.`,
      });
    }

    const priceUnit = item.priceUnit || 'Daily';
    const units = priceUnit === 'Hourly' ? Number(hours || days * 8) : days;
    const totalCost = units * item.pricePerDay;
    const count = await db.count('rentalBookings');
    const bookingCode = `UH-RNT-${2001 + count}`;

    const booking = await db.insert('rentalBookings', {
      bookingCode,
      equipmentId: item.id,
      equipmentName: item.name,
      ownerId: item.ownerId,
      ownerName: item.ownerName,
      renterId: req.user.id,
      renterName: req.user.name,
      renterPhone: renterPhone || req.user.phone || '',
      startDate,
      endDate,
      days,
      hours: priceUnit === 'Hourly' ? units : undefined,
      priceUnit,
      pricePerDay: item.pricePerDay,
      totalCost,
      purpose,
      status: 'Pending',
    });

    await db.notify(
      item.ownerId,
      'rental',
      `Rental Request ${bookingCode}`,
      `${req.user.name} requested ${item.name} (${startDate} to ${endDate}, ₹${totalCost}).`,
      '/my-equipment'
    );
    await db.logActivity(req.user.id, req.user.name, 'RENTAL_REQUEST', `${bookingCode} for ${item.name}`);
    res.status(201).json({ booking });
  })
);

router.put(
  '/bookings/:bookingId/status',
  requireAuth,
  validate(z.object({ status: z.enum(['Confirmed', 'Rejected', 'Completed', 'Cancelled']) })),
  asyncHandler(async (req, res) => {
    const booking = await db.findById('rentalBookings', req.params.bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const isOwner = booking.ownerId === req.user.id || isAdminUser(req.user);
    const isRenter = booking.renterId === req.user.id;
    const target = req.body.status;

    if (target === 'Cancelled' && !isRenter && !isOwner) {
      return res.status(403).json({ error: 'Not authorized to cancel this booking.' });
    }
    if (['Confirmed', 'Rejected', 'Completed'].includes(target) && !isOwner) {
      return res.status(403).json({ error: 'Only the equipment owner can update this booking status.' });
    }

    if (target === 'Confirmed') {
      const confirmed = await db.list('rentalBookings', { equipmentId: booking.equipmentId, status: 'Confirmed' });
      const conflict = confirmed.find(
        (b) => b.id !== booking.id && datesOverlap(booking.startDate, booking.endDate, b.startDate, b.endDate)
      );
      if (conflict) {
        return res.status(409).json({
          error: `Cannot confirm: overlaps with confirmed booking ${conflict.bookingCode} (${conflict.startDate} to ${conflict.endDate}).`,
        });
      }
    }

    const updated = await db.update('rentalBookings', booking.id, { status: target });
    const notifyTarget = isOwner ? booking.renterId : booking.ownerId;
    await db.notify(
      notifyTarget,
      'rental',
      `Rental ${booking.bookingCode}: ${target}`,
      `${booking.equipmentName} booking is now ${target}.`,
      '/dashboard?tab=rentals'
    );
    res.json({ booking: updated });
  })
);

router.post(
  '/:id/reviews',
  requireAuth,
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const item = await db.findById('equipment', req.params.id);
    if (!item) return res.status(404).json({ error: 'Equipment not found.' });
    const review = await db.insert('reviews', {
      targetType: 'equipment',
      targetId: item.id,
      userId: req.user.id,
      userName: req.user.name,
      rating: req.body.rating,
      comment: req.body.comment.trim(),
    });
    const reviews = await db.list('reviews', { targetType: 'equipment', targetId: item.id });
    const avg = Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1));
    await db.update('equipment', item.id, { ratingAvg: avg, ratingCount: reviews.length });
    res.status(201).json({ review, ratingAvg: avg, ratingCount: reviews.length });
  })
);

export default router;
