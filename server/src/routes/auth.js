import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../config/database.js';
import { isAdminUser, requireAuth, sanitizeUser, signToken } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = Router();

const SELF_ROLES = ['farmer', 'customer', 'equipment_owner', 'gardener'];
const NEED_IDS = [
  'buy_products',
  'sell_products',
  'rent_equipment',
  'list_equipment',
  'explore_services',
];

const registerSchema = z
  .object({
    name: z.string().min(2).max(80),
    email: z.string().email(),
    password: z.string().min(6).max(100),
    confirmPassword: z.string().min(6).max(100).optional(),
    role: z.enum(['farmer', 'customer', 'equipment_owner', 'gardener']).optional(),
    roles: z.array(z.enum(['farmer', 'customer', 'equipment_owner', 'gardener'])).min(1).optional(),
    phone: z.string().min(6).max(20).optional().default(''),
    location: z.string().max(120).optional().default(''),
    farmName: z.string().max(120).optional().default(''),
  })
  .refine((data) => !data.confirmPassword || data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const profileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().max(20).optional(),
  addressText: z.string().max(260).optional(),
  district: z.string().max(80).optional(),
  state: z.string().max(80).optional(),
  location: z.string().max(140).optional(),
  bio: z.string().max(600).optional(),
  avatarUrl: z.string().max(500).optional(),
  // Multi-role selection (cannot self-assign admin!)
  roles: z.array(z.enum(['farmer', 'customer', 'equipment_owner', 'gardener'])).min(1).optional(),
  // Farmer profile fields
  farmName: z.string().max(120).optional(),
  farmLocation: z.string().max(140).optional(),
  farmType: z.string().max(80).optional(),
  mainCrops: z.string().max(300).optional(),
  farmDescription: z.string().max(800).optional(),
  // Equipment owner fields
  ownerName: z.string().max(120).optional(),
  businessName: z.string().max(120).optional(),
  equipmentLocation: z.string().max(140).optional(),
  ownerContact: z.string().max(60).optional(),
  profileCompleted: z.boolean().optional(),
  selectedNeeds: z.array(z.enum(NEED_IDS)).optional(),
  address: z
    .object({
      name: z.string().max(100).optional(),
      phone: z.string().max(20).optional(),
      street: z.string().max(200).optional(),
      district: z.string().max(80).optional(),
      city: z.string().max(80).optional(),
      state: z.string().max(80).optional(),
      pincode: z.string().max(12).optional(),
    })
    .optional(),
});

const preferencesSchema = z.object({
  selectedNeeds: z.array(z.enum(NEED_IDS)).min(1),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(100),
});

const forgotSchema = z.object({ email: z.string().email() });
const resetSchema = z.object({
  email: z.string().email(),
  resetCode: z.string().min(4),
  newPassword: z.string().min(6).max(100),
});

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const email = req.body.email.trim().toLowerCase();
    const existing = await db.findOne('users', { email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const requestedRoles =
      Array.isArray(req.body.roles) && req.body.roles.length > 0
        ? req.body.roles.filter((r) => SELF_ROLES.includes(r))
        : req.body.role
        ? [req.body.role]
        : ['customer'];
    const roles = [...new Set(requestedRoles)];
    const primaryRole = roles[0] || 'customer';

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const user = await db.insert('users', {
      name: req.body.name.trim(),
      email,
      passwordHash,
      role: primaryRole,
      roles,
      phone: req.body.phone.trim(),
      location: req.body.location.trim(),
      farmName: req.body.farmName.trim(),
      bio: '',
      avatarUrl: '',
      district: '',
      state: '',
      addressText: '',
      farmLocation: '',
      farmType: '',
      mainCrops: '',
      farmDescription: '',
      ownerName: '',
      businessName: '',
      equipmentLocation: '',
      ownerContact: '',
      selectedNeeds: [],
      profileCompleted: false,
      wishlist: [],
      cart: [],
      isActive: true,
      ratingAvg: 0,
      ratingCount: 0,
    });
    const token = signToken(user);
    await db.notify(
      user.id,
      'system',
      'Welcome to UzhavanHub!',
      'Complete your profile to unlock buying, selling, equipment rental, and smart tools with one account.',
      '/profile-setup'
    );
    await db.logActivity(user.id, user.name, 'REGISTER', `Registered account (${roles.join(', ')})`);
    res.status(201).json({ token, user: sanitizeUser(user) });
  })
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const email = req.body.email.trim().toLowerCase();
    const user = await db.findOne('users', { email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.isActive === false) {
      return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
    }
    const match = await bcrypt.compare(req.body.password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = signToken(user);
    await db.logActivity(user.id, user.name, 'LOGIN', 'User signed in');
    res.json({ token, user: sanitizeUser(user) });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const activity = await db.list('activityLogs', { userId: req.user.id }, { limit: 20 });
    res.json({ user: req.user, activity });
  })
);

router.put(
  '/profile',
  requireAuth,
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const patch = { ...req.body };

    if (patch.roles) {
      const cleanRoles = [...new Set(patch.roles.filter((r) => SELF_ROLES.includes(r)))];
      // Preserve admin role if user is already an admin
      if (isAdminUser(req.user) && !cleanRoles.includes('admin')) {
        cleanRoles.push('admin');
      }
      patch.roles = cleanRoles;
      patch.role = isAdminUser(req.user) ? 'admin' : cleanRoles[0] || req.user.role;
    }

    if (patch.district || patch.state) {
      const locParts = [patch.district ?? req.user.district, patch.state ?? req.user.state].filter(Boolean);
      if (!patch.location && locParts.length > 0) {
        patch.location = locParts.join(', ');
      }
    }

    if (patch.addressText || patch.district || patch.state) {
      patch.address = {
        ...(req.user.address || {}),
        ...(patch.address || {}),
        name: patch.name ?? req.user.name,
        phone: patch.phone ?? req.user.phone,
        street: patch.address?.street ?? patch.addressText ?? req.user.addressText ?? '',
        district: patch.address?.district ?? patch.district ?? req.user.district ?? '',
        city: patch.address?.city ?? patch.district ?? req.user.district ?? req.user.location ?? '',
        state: patch.address?.state ?? patch.state ?? req.user.state ?? '',
      };
    }

    const updated = await db.update('users', req.user.id, patch);
    await db.logActivity(req.user.id, updated.name, 'PROFILE_UPDATE', 'Updated profile & role details');
    res.json({ user: sanitizeUser(updated) });
  })
);

router.put(
  '/preferences',
  requireAuth,
  validate(preferencesSchema),
  asyncHandler(async (req, res) => {
    const needs = [...new Set(req.body.selectedNeeds)];
    const updated = await db.update('users', req.user.id, { selectedNeeds: needs });
    await db.logActivity(
      req.user.id,
      updated.name,
      'PREFERENCES_UPDATE',
      `Selected needs: ${needs.join(', ')}`
    );
    res.json({ user: sanitizeUser(updated) });
  })
);

router.put(
  '/change-password',
  requireAuth,
  validate(passwordSchema),
  asyncHandler(async (req, res) => {
    const fullUser = await db.findById('users', req.user.id);
    const ok = await bcrypt.compare(req.body.currentPassword, fullUser.passwordHash);
    if (!ok) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    const passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    await db.update('users', req.user.id, { passwordHash });
    await db.logActivity(req.user.id, req.user.name, 'PASSWORD_CHANGE', 'Changed account password');
    res.json({ message: 'Password updated successfully.' });
  })
);

router.post(
  '/forgot-password',
  validate(forgotSchema),
  asyncHandler(async (req, res) => {
    const email = req.body.email.trim().toLowerCase();
    const user = await db.findOne('users', { email });
    if (!user) {
      return res.json({
        message: 'If this email exists, a demo password reset code has been generated.',
      });
    }
    const code = String(crypto.randomInt(100000, 999999));
    await db.update('users', user.id, {
      resetToken: code,
      resetTokenExp: Date.now() + 15 * 60 * 1000,
    });
    res.json({
      message: 'Demo Mode: No email server is configured. Use the temporary code below to reset your password (expires in 15 min).',
      demoResetCode: code,
      isDemoMode: true,
    });
  })
);

router.post(
  '/reset-password',
  validate(resetSchema),
  asyncHandler(async (req, res) => {
    const email = req.body.email.trim().toLowerCase();
    const user = await db.findOne('users', { email });
    if (!user || !user.resetToken || user.resetToken !== req.body.resetCode.trim()) {
      return res.status(400).json({ error: 'Invalid email or reset code.' });
    }
    if (Date.now() > Number(user.resetTokenExp || 0)) {
      return res.status(400).json({ error: 'Reset code has expired. Please request a new one.' });
    }
    const passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    await db.update('users', user.id, { passwordHash, resetToken: null, resetTokenExp: null });
    await db.logActivity(user.id, user.name, 'PASSWORD_RESET', 'Reset password via demo reset code');
    res.json({ message: 'Password reset successfully. You may now sign in.' });
  })
);

router.get(
  '/directory',
  requireAuth,
  asyncHandler(async (req, res) => {
    const users = await db.list('users');
    const filtered = users
      .filter((u) => u.id !== req.user.id && u.isActive !== false)
      .map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        roles: Array.isArray(u.roles) && u.roles.length ? u.roles : [u.role],
        location: u.location,
        avatarUrl: u.avatarUrl,
      }));
    res.json({ users: filtered });
  })
);

export default router;
