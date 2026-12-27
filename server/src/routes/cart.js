import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = Router();

async function hydrateCart(userId) {
  const user = await db.findById('users', userId);
  const rawCart = Array.isArray(user?.cart) ? user.cart : [];
  const items = [];
  let changed = false;

  for (const entry of rawCart) {
    const product = await db.findById('products', entry.productId);
    if (!product || product.isActive === false) {
      changed = true;
      continue;
    }
    const maxQty = Math.max(0, Number(product.stock || 0));
    const qty = maxQty > 0 ? Math.min(Math.max(1, Number(entry.qty || 1)), maxQty) : Number(entry.qty || 1);
    items.push({ product, qty });
  }

  if (changed) {
    await db.update('users', userId, {
      cart: items.map((i) => ({ productId: i.product.id, qty: i.qty })),
    });
  }

  const totalAmount = items.reduce((s, i) => s + Number(i.product.price || 0) * i.qty, 0);
  const totalCount = items.reduce((s, i) => s + i.qty, 0);
  return { items, totalAmount, totalCount };
}

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await hydrateCart(req.user.id));
  })
);

router.post(
  '/',
  requireAuth,
  validate(
    z.object({
      productId: z.string().min(1),
      qty: z.coerce.number().int().positive().max(10000).default(1),
    })
  ),
  asyncHandler(async (req, res) => {
    const { productId, qty } = req.body;
    const product = await db.findById('products', productId);
    if (!product || product.isActive === false || product.available === false) {
      return res.status(404).json({ error: 'Product is not available.' });
    }
    if (product.stock <= 0) {
      return res.status(400).json({ error: 'This product is currently out of stock.' });
    }

    const user = await db.findById('users', req.user.id);
    const cart = Array.isArray(user?.cart) ? [...user.cart] : [];
    const idx = cart.findIndex((i) => i.productId === productId);
    if (idx >= 0) {
      cart[idx] = { productId, qty: Math.min(product.stock, cart[idx].qty + qty) };
    } else {
      cart.push({ productId, qty: Math.min(product.stock, qty) });
    }
    await db.update('users', req.user.id, { cart });
    res.status(201).json(await hydrateCart(req.user.id));
  })
);

router.put(
  '/:productId',
  requireAuth,
  validate(z.object({ qty: z.coerce.number().int().min(0).max(10000) })),
  asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const { qty } = req.body;
    const user = await db.findById('users', req.user.id);
    let cart = Array.isArray(user?.cart) ? [...user.cart] : [];

    if (qty <= 0) {
      cart = cart.filter((i) => i.productId !== productId);
    } else {
      const product = await db.findById('products', productId);
      if (!product) return res.status(404).json({ error: 'Product not found.' });
      const clamped = Math.min(qty, Math.max(1, product.stock));
      const idx = cart.findIndex((i) => i.productId === productId);
      if (idx >= 0) cart[idx] = { productId, qty: clamped };
      else cart.push({ productId, qty: clamped });
    }

    await db.update('users', req.user.id, { cart });
    res.json(await hydrateCart(req.user.id));
  })
);

router.delete(
  '/:productId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await db.findById('users', req.user.id);
    const cart = (Array.isArray(user?.cart) ? user.cart : []).filter(
      (i) => i.productId !== req.params.productId
    );
    await db.update('users', req.user.id, { cart });
    res.json(await hydrateCart(req.user.id));
  })
);

router.delete(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    await db.update('users', req.user.id, { cart: [] });
    res.json({ items: [], totalAmount: 0, totalCount: 0 });
  })
);

export default router;
