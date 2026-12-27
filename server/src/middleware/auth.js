import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { db } from '../config/database.js';

export function signToken(user) {
  const roles = Array.isArray(user.roles) && user.roles.length > 0 ? user.roles : [user.role];
  return jwt.sign({ sub: user.id, role: user.role, roles, email: user.email }, env.jwtSecret, {
    expiresIn: '7d',
  });
}

export function isAdminUser(user) {
  if (!user) return false;
  return user.role === 'admin' || (Array.isArray(user.roles) && user.roles.includes('admin'));
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, resetToken, resetTokenExp, ...safe } = user;
  const roles =
    Array.isArray(safe.roles) && safe.roles.length > 0
      ? [...new Set(safe.roles)]
      : safe.role
      ? [safe.role]
      : ['customer'];
  return {
    ...safe,
    roles,
    selectedNeeds: Array.isArray(safe.selectedNeeds) ? safe.selectedNeeds : [],
    profileCompleted: safe.profileCompleted ?? true,
    district: safe.district || '',
    state: safe.state || '',
    addressText: typeof safe.address === 'string' ? safe.address : safe.addressText || '',
    farmLocation: safe.farmLocation || '',
    farmType: safe.farmType || '',
    mainCrops: safe.mainCrops || '',
    farmDescription: safe.farmDescription || '',
    ownerName: safe.ownerName || '',
    businessName: safe.businessName || '',
    equipmentLocation: safe.equipmentLocation || '',
    ownerContact: safe.ownerContact || '',
  };
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await db.findById('users', payload.sub);
    if (!user || user.isActive === false) {
      return res.status(401).json({ error: 'Account not found or deactivated.' });
    }
    req.user = sanitizeUser(user);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (token) {
      const payload = jwt.verify(token, env.jwtSecret);
      const user = await db.findById('users', payload.sub);
      if (user && user.isActive !== false) {
        req.user = sanitizeUser(user);
      }
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const userRoles = Array.isArray(req.user.roles) ? req.user.roles : [req.user.role];
    const hasMatch =
      userRoles.includes(req.user.role) && allowedRoles.includes(req.user.role)
        ? true
        : userRoles.some((r) => allowedRoles.includes(r));
    if (!hasMatch) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    next();
  };
}
