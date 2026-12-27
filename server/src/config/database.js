import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from './env.js';
import { COLLECTIONS } from '../models/mongooseSchemas.js';

let sqliteDb = null;
let mode = 'uninitialized'; // 'mongodb' | 'sqlite-local'
let mongoConn = null;

function ensureDirs() {
  fs.mkdirSync(env.dataDir, { recursive: true });
  fs.mkdirSync(env.uploadsDir, { recursive: true });
}

function initSqlite() {
  ensureDirs();
  const dbPath = path.join(env.dataDir, 'uzhavanhub.sqlite');
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS documents (
      collection TEXT NOT NULL,
      id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (collection, id)
    );
    CREATE INDEX IF NOT EXISTS idx_docs_collection ON documents(collection);
    CREATE INDEX IF NOT EXISTS idx_docs_created ON documents(collection, created_at);
  `);
  mode = 'sqlite-local';
  console.log(`[DB] Connected to persistent local SQLite store: ${dbPath}`);
}

export async function connectDatabase() {
  ensureDirs();
  if (env.mongodbUri) {
    try {
      mongoConn = await mongoose.connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 5000,
      });
      // For full flexibility across all 20 collections in Mongoose mode too,
      // store generic collections via dynamic models or schema models.
      mode = 'mongodb';
      console.log(`[DB] Connected to MongoDB: ${env.mongodbUri.replace(/\/\/.*@/, '//***@')}`);
      return mode;
    } catch (err) {
      console.warn(`[DB] MongoDB unreachable (${err.message}). Falling back to persistent local SQLite store.`);
    }
  }
  initSqlite();
  return mode;
}

export function getDbMode() {
  return mode;
}

function getDynamicMongoModel(collection) {
  const modelName = `UH_${collection}`;
  if (mongoose.models[modelName]) return mongoose.models[modelName];
  const schema = new mongoose.Schema(
    { _id: { type: String } },
    { strict: false, collection, timestamps: false, versionKey: false }
  );
  return mongoose.model(modelName, schema);
}

export function newId() {
  return crypto.randomUUID();
}

function matchesQuery(doc, query = {}) {
  if (!query || typeof query !== 'object') return true;
  for (const [key, expected] of Object.entries(query)) {
    const val = key.includes('.')
      ? key.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), doc)
      : doc[key];
    if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
      if ('$in' in expected && !expected.$in.includes(val)) return false;
      if ('$ne' in expected && val === expected.$ne) return false;
      if ('$gte' in expected && !(val >= expected.$gte)) return false;
      if ('$lte' in expected && !(val <= expected.$lte)) return false;
      if ('$contains' in expected) {
        if (!String(val || '').toLowerCase().includes(String(expected.$contains).toLowerCase())) return false;
      }
    } else if (val !== expected) {
      return false;
    }
  }
  return true;
}

export const db = {
  async list(collection, query = {}, options = {}) {
    let rows = [];
    if (mode === 'mongodb' && mongoConn) {
      const M = getDynamicMongoModel(collection);
      const raw = await M.find({}).lean();
      rows = raw.map((d) => ({ ...d, id: d.id || String(d._id) }));
    } else {
      const stmt = sqliteDb.prepare(
        'SELECT data FROM documents WHERE collection = ? ORDER BY created_at DESC'
      );
      rows = stmt.all(collection).map((r) => JSON.parse(r.data));
    }
    let filtered = rows.filter((d) => matchesQuery(d, query));
    if (options.sort) {
      const { field, dir = 'desc' } = options.sort;
      filtered.sort((a, b) => {
        const av = a[field] ?? '';
        const bv = b[field] ?? '';
        if (av < bv) return dir === 'asc' ? -1 : 1;
        if (av > bv) return dir === 'asc' ? 1 : -1;
        return 0;
      });
    }
    if (options.limit) {
      filtered = filtered.slice(0, options.limit);
    }
    return filtered;
  },

  async findById(collection, id) {
    if (!id) return null;
    if (mode === 'mongodb' && mongoConn) {
      const M = getDynamicMongoModel(collection);
      const doc = await M.findById(String(id)).lean();
      return doc ? { ...doc, id: doc.id || String(doc._id) } : null;
    }
    const stmt = sqliteDb.prepare('SELECT data FROM documents WHERE collection = ? AND id = ?');
    const row = stmt.get(collection, String(id));
    return row ? JSON.parse(row.data) : null;
  },

  async findOne(collection, query = {}) {
    const items = await this.list(collection, query);
    return items[0] || null;
  },

  async insert(collection, payload) {
    const now = new Date().toISOString();
    const id = payload.id || newId();
    const doc = {
      ...payload,
      id,
      createdAt: payload.createdAt || now,
      updatedAt: now,
    };
    if (mode === 'mongodb' && mongoConn) {
      const M = getDynamicMongoModel(collection);
      await M.create({ ...doc, _id: id });
      return doc;
    }
    const stmt = sqliteDb.prepare(
      'INSERT INTO documents (collection, id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
    );
    stmt.run(collection, id, JSON.stringify(doc), doc.createdAt, doc.updatedAt);
    return doc;
  },

  async update(collection, id, patch) {
    const existing = await this.findById(collection, id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const updated = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: now,
    };
    if (mode === 'mongodb' && mongoConn) {
      const M = getDynamicMongoModel(collection);
      await M.findByIdAndUpdate(String(id), { ...updated, _id: String(id) }, { upsert: false });
      return updated;
    }
    const stmt = sqliteDb.prepare(
      'UPDATE documents SET data = ?, updated_at = ? WHERE collection = ? AND id = ?'
    );
    stmt.run(JSON.stringify(updated), now, collection, String(id));
    return updated;
  },

  async remove(collection, id) {
    if (mode === 'mongodb' && mongoConn) {
      const M = getDynamicMongoModel(collection);
      const res = await M.findByIdAndDelete(String(id));
      return Boolean(res);
    }
    const stmt = sqliteDb.prepare('DELETE FROM documents WHERE collection = ? AND id = ?');
    const info = stmt.run(collection, String(id));
    return info.changes > 0;
  },

  async count(collection, query = {}) {
    const items = await this.list(collection, query);
    return items.length;
  },

  async logActivity(userId, userName, action, details = '') {
    try {
      await this.insert('activityLogs', {
        userId: userId || 'system',
        userName: userName || 'System',
        action,
        details,
      });
    } catch {
      // non-fatal
    }
  },

  async notify(userId, type, title, message, link = '') {
    if (!userId) return null;
    return this.insert('notifications', {
      userId,
      type,
      title,
      message,
      link,
      read: false,
    });
  },
};

export { COLLECTIONS };
