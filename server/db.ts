import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { createClient, type Client, type InValue, type ResultSet } from '@libsql/client';

const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN?.trim();

export const isTurso = Boolean(tursoUrl);

let dbUrl: string;
if (tursoUrl) {
  dbUrl = tursoUrl;
} else {
  const DATA_DIR = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  dbUrl = `file:${path.join(DATA_DIR, 'farmer_market.db')}`;
}

export const db: Client = createClient({
  url: dbUrl,
  ...(tursoAuthToken ? { authToken: tursoAuthToken } : {}),
});

export async function queryAll<T>(sql: string, args: InValue[] = []): Promise<T[]> {
  const res = await db.execute({ sql, args });
  return res.rows as unknown as T[];
}

export async function queryOne<T>(sql: string, args: InValue[] = []): Promise<T | undefined> {
  const res = await db.execute({ sql, args });
  return res.rows[0] as unknown as T | undefined;
}

export async function executeSql(sql: string, args: InValue[] = []): Promise<ResultSet> {
  return db.execute({ sql, args });
}

export async function initDatabase(): Promise<void> {
  if (!isTurso) {
    await db.execute('PRAGMA journal_mode = WAL;');
  }
  await db.execute('PRAGMA foreign_keys = ON;');

  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('FARMER', 'CUSTOMER', 'ADMIN')),
      phone TEXT NOT NULL,
      district TEXT NOT NULL,
      village TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      crop_name_kn TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL CHECK(category IN ('Vegetables', 'Fruits', 'Grains & Millets', 'Pulses', 'Spices & Coffee', 'Oilseeds')),
      quantity REAL NOT NULL,
      unit TEXT NOT NULL CHECK(unit IN ('kg', 'quintal', 'dozen', 'bundle', 'crate')),
      price REAL NOT NULL,
      district TEXT NOT NULL,
      village TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      harvest_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('AVAILABLE', 'LOW_STOCK', 'SOLD_OUT')) DEFAULT 'AVAILABLE',
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS markets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_kn TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL,
      district TEXT NOT NULL,
      market_days TEXT NOT NULL,
      hours TEXT NOT NULL,
      phone TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      maps_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS market_prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      market_id INTEGER NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      category TEXT NOT NULL,
      min_price REAL NOT NULL,
      max_price REAL NOT NULL,
      modal_price REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'kg',
      recorded_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favourites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(customer_id, crop_id)
    );

    CREATE INDEX IF NOT EXISTS idx_crops_district ON crops(district);
    CREATE INDEX IF NOT EXISTS idx_crops_category ON crops(category);
    CREATE INDEX IF NOT EXISTS idx_crops_farmer ON crops(farmer_id);
    CREATE INDEX IF NOT EXISTS idx_prices_crop ON market_prices(crop_name);
    CREATE INDEX IF NOT EXISTS idx_prices_market ON market_prices(market_id);
  `);
}

export const KARNATAKA_DISTRICTS: Record<string, { lat: number; lng: number }> = {
  'Bengaluru Rural': { lat: 13.2846, lng: 77.6078 },
  'Bengaluru Urban': { lat: 12.9716, lng: 77.5946 },
  Mandya: { lat: 12.5218, lng: 76.8951 },
  Mysuru: { lat: 12.2958, lng: 76.6394 },
  Hassan: { lat: 13.0033, lng: 76.1004 },
  Kolar: { lat: 13.1362, lng: 78.1291 },
  Haveri: { lat: 14.7951, lng: 75.3991 },
  Belagavi: { lat: 15.8497, lng: 74.4977 },
  Dharwad: { lat: 15.4589, lng: 75.0078 },
  Shivamogga: { lat: 13.9299, lng: 75.5681 },
  Kodagu: { lat: 12.3375, lng: 75.8069 },
  Tumakuru: { lat: 13.3379, lng: 77.1173 },
  Davanagere: { lat: 14.4644, lng: 75.9218 },
  Kalaburagi: { lat: 17.3297, lng: 76.8343 },
  Ballari: { lat: 15.1394, lng: 76.9214 },
  Udupi: { lat: 13.3409, lng: 74.7421 },
  Chikkamagaluru: { lat: 13.3161, lng: 75.772 },
  Chikkaballapur: { lat: 13.4355, lng: 77.7315 },
  Ramanagara: { lat: 12.715, lng: 77.2814 },
};

/**
 * Computes great-circle distance in kilometers between two coordinates using the Haversine formula.
 */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
