import bcrypt from 'bcryptjs';
import { Router, type Response } from 'express';
import {
  attachUser,
  clearSessionCookie,
  createSession,
  deleteSession,
  extractToken,
  requireAuth,
  requireRole,
  setSessionCookie,
  toSafeUser,
  type AuthenticatedRequest,
} from './auth.ts';
import { db, haversineKm, KARNATAKA_DISTRICTS } from './db.ts';
import { getImageForCategory } from './seed.ts';
import type { CropCategory, CropRecord, CropStatus, CropUnit, MarketPriceRecord, MarketRecord, UserRecord, UserRole } from './types.ts';

const VALID_CATEGORIES: CropCategory[] = [
  'Vegetables',
  'Fruits',
  'Grains & Millets',
  'Pulses',
  'Spices & Coffee',
  'Oilseeds',
];
const VALID_UNITS: CropUnit[] = ['kg', 'quintal', 'dozen', 'bundle', 'crate'];
const VALID_STATUSES: CropStatus[] = ['AVAILABLE', 'LOW_STOCK', 'SOLD_OUT'];

export const apiRouter = Router();
apiRouter.use(attachUser);

// Health check
apiRouter.get('/health', (_req, res: Response) => {
  res.json({ status: 'ok', database: 'sqlite', region: 'Karnataka' });
});

// Karnataka Districts Metadata
apiRouter.get('/meta/districts', (_req, res: Response) => {
  const districts = Object.entries(KARNATAKA_DISTRICTS)
    .map(([name, coords]) => ({ name, ...coords }))
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json({ districts });
});

// ---------------- AUTH ----------------

apiRouter.post('/auth/register', (req: AuthenticatedRequest, res: Response) => {
  const { name, email, password, role, phone, district, village } = req.body || {};

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  // Only FARMER and CUSTOMER can self-register
  const requestedRole: UserRole = role === 'FARMER' ? 'FARMER' : 'CUSTOMER';
  if (!phone || typeof phone !== 'string' || phone.trim().length < 8) {
    res.status(400).json({ error: 'Please enter a valid phone number.' });
    return;
  }
  if (!district || typeof district !== 'string' || !KARNATAKA_DISTRICTS[district]) {
    res.status(400).json({ error: 'Please select a valid Karnataka district.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, phone, district, village, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    )
    .run(
      name.trim(),
      normalizedEmail,
      passwordHash,
      requestedRole,
      phone.trim(),
      district,
      typeof village === 'string' ? village.trim() : ''
    );

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid)) as unknown as UserRecord;
  const token = createSession(userRow.id);
  setSessionCookie(res, token);

  res.status(201).json({ user: toSafeUser(userRow), token });
});

apiRouter.post('/auth/login', (req: AuthenticatedRequest, res: Response) => {
  const { email, password } = req.body || {};
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedEmail || typeof password !== 'string') {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail) as unknown as UserRecord | undefined;
  if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (!userRow.active) {
    res.status(403).json({ error: 'Your account has been deactivated by an administrator.' });
    return;
  }

  const token = createSession(userRow.id);
  setSessionCookie(res, token);
  res.json({ user: toSafeUser(userRow), token });
});

apiRouter.post('/auth/logout', (req: AuthenticatedRequest, res: Response) => {
  const { token } = extractToken(req);
  if (token) {
    deleteSession(token);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

apiRouter.get('/auth/me', (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user || null });
});

// ---------------- CROPS ----------------

apiRouter.get('/crops/featured', (req: AuthenticatedRequest, res: Response) => {
  const favIds = new Set<number>();
  if (req.user) {
    const favRows = db.prepare('SELECT crop_id FROM favourites WHERE customer_id = ?').all(req.user.id) as Array<{
      crop_id: number;
    }>;
    for (const r of favRows) favIds.add(r.crop_id);
  }

  const rows = db
    .prepare(
      `SELECT c.*, u.name as farmer_name, u.phone as farmer_phone, u.email as farmer_email
       FROM crops c
       JOIN users u ON u.id = c.farmer_id
       WHERE c.status != 'SOLD_OUT' AND u.active = 1
       ORDER BY c.id DESC
       LIMIT 6`
    )
    .all() as unknown as CropRecord[];

  res.json({
    crops: rows.map((r) => ({ ...r, is_favourite: favIds.has(r.id) })),
  });
});

apiRouter.get('/crops', (req: AuthenticatedRequest, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const farmerId = req.query.farmerId ? Number(req.query.farmerId) : null;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
  const lat = req.query.lat ? Number(req.query.lat) : null;
  const lng = req.query.lng ? Number(req.query.lng) : null;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 12));

  const conditions: string[] = ['u.active = 1'];
  const params: Array<string | number> = [];

  if (search) {
    conditions.push('(LOWER(c.crop_name) LIKE ? OR LOWER(c.crop_name_kn) LIKE ? OR LOWER(c.village) LIKE ? OR LOWER(c.district) LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }
  if (category && category !== 'ALL') {
    conditions.push('c.category = ?');
    params.push(category);
  }
  if (district && district !== 'ALL') {
    conditions.push('c.district = ?');
    params.push(district);
  }
  if (status && status !== 'ALL') {
    conditions.push('c.status = ?');
    params.push(status);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice) && maxPrice > 0) {
    conditions.push('c.price <= ?');
    params.push(maxPrice);
  }
  if (farmerId !== null && !Number.isNaN(farmerId)) {
    conditions.push('c.farmer_id = ?');
    params.push(farmerId);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT c.*, u.name as farmer_name, u.phone as farmer_phone, u.email as farmer_email
       FROM crops c
       JOIN users u ON u.id = c.farmer_id
       ${whereClause}`
    )
    .all(...params) as unknown as CropRecord[];

  const favIds = new Set<number>();
  if (req.user) {
    const favRows = db.prepare('SELECT crop_id FROM favourites WHERE customer_id = ?').all(req.user.id) as Array<{
      crop_id: number;
    }>;
    for (const r of favRows) favIds.add(r.crop_id);
  }

  const hasCoords = lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng);

  const enriched = rows.map((row) => ({
    ...row,
    is_favourite: favIds.has(row.id),
    distance_km: hasCoords ? haversineKm(lat!, lng!, row.latitude, row.longitude) : null,
  }));

  enriched.sort((a, b) => {
    if (sort === 'distance' && hasCoords) {
      return (a.distance_km ?? 99999) - (b.distance_km ?? 99999);
    }
    if (sort === 'price_asc') return a.price - b.price;
    if (sort === 'price_desc') return b.price - a.price;
    if (sort === 'name_asc') return a.crop_name.localeCompare(b.crop_name);
    return b.id - a.id;
  });

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * limit;
  const items = enriched.slice(offset, offset + limit);

  res.json({
    items,
    total,
    page: safePage,
    limit,
    totalPages,
  });
});

apiRouter.get('/crops/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: 'Invalid crop ID' });
    return;
  }

  const row = db
    .prepare(
      `SELECT c.*, u.name as farmer_name, u.phone as farmer_phone, u.email as farmer_email
       FROM crops c
       JOIN users u ON u.id = c.farmer_id
       WHERE c.id = ?`
    )
    .get(id) as unknown as CropRecord | undefined;

  if (!row) {
    res.status(404).json({ error: 'Crop listing not found' });
    return;
  }

  let isFav = false;
  if (req.user) {
    const fav = db
      .prepare('SELECT id FROM favourites WHERE customer_id = ? AND crop_id = ?')
      .get(req.user.id, id);
    isFav = Boolean(fav);
  }

  res.json({ crop: { ...row, is_favourite: isFav } });
});

apiRouter.post('/crops', requireAuth, requireRole('FARMER', 'ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const {
    crop_name,
    crop_name_kn,
    category,
    quantity,
    unit,
    price,
    district,
    village,
    harvest_date,
    status,
    description,
    farmer_id,
  } = req.body || {};

  if (!crop_name || typeof crop_name !== 'string' || crop_name.trim().length < 2) {
    res.status(400).json({ error: 'Crop name is required (at least 2 characters).' });
    return;
  }
  if (!VALID_CATEGORIES.includes(category)) {
    res.status(400).json({ error: 'Invalid crop category.' });
    return;
  }
  const numQty = Number(quantity);
  if (Number.isNaN(numQty) || numQty <= 0) {
    res.status(400).json({ error: 'Quantity must be greater than zero.' });
    return;
  }
  if (!VALID_UNITS.includes(unit)) {
    res.status(400).json({ error: 'Invalid unit selected.' });
    return;
  }
  const numPrice = Number(price);
  if (Number.isNaN(numPrice) || numPrice <= 0) {
    res.status(400).json({ error: 'Price must be greater than zero.' });
    return;
  }
  if (!district || !KARNATAKA_DISTRICTS[district]) {
    res.status(400).json({ error: 'Please select a valid Karnataka district.' });
    return;
  }
  if (!village || typeof village !== 'string' || village.trim().length < 2) {
    res.status(400).json({ error: 'Village or town name is required.' });
    return;
  }
  const safeStatus: CropStatus = VALID_STATUSES.includes(status) ? status : 'AVAILABLE';
  const safeDate =
    typeof harvest_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(harvest_date)
      ? harvest_date
      : new Date().toISOString().slice(0, 10);

  let ownerId = req.user!.id;
  if (req.user!.role === 'ADMIN' && farmer_id) {
    const targetFarmer = db.prepare('SELECT id FROM users WHERE id = ?').get(Number(farmer_id)) as { id: number } | undefined;
    if (targetFarmer) ownerId = targetFarmer.id;
  }

  const coords = KARNATAKA_DISTRICTS[district];
  const imageUrl = getImageForCategory(category);

  const result = db
    .prepare(
      `INSERT INTO crops (
        farmer_id, crop_name, crop_name_kn, category, quantity, unit, price,
        district, village, latitude, longitude, harvest_date, status, description, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      ownerId,
      crop_name.trim(),
      typeof crop_name_kn === 'string' ? crop_name_kn.trim() : '',
      category,
      numQty,
      unit,
      numPrice,
      district,
      village.trim(),
      coords.lat,
      coords.lng,
      safeDate,
      safeStatus,
      typeof description === 'string' ? description.trim() : '',
      imageUrl
    );

  const created = db
    .prepare(
      `SELECT c.*, u.name as farmer_name, u.phone as farmer_phone, u.email as farmer_email
       FROM crops c JOIN users u ON u.id = c.farmer_id WHERE c.id = ?`
    )
    .get(Number(result.lastInsertRowid)) as unknown as CropRecord;

  res.status(201).json({ crop: created });
});

apiRouter.put('/crops/:id', requireAuth, requireRole('FARMER', 'ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM crops WHERE id = ?').get(id) as unknown as CropRecord | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Crop listing not found.' });
    return;
  }
  if (req.user!.role !== 'ADMIN' && existing.farmer_id !== req.user!.id) {
    res.status(403).json({ error: 'You can only edit your own crop listings.' });
    return;
  }

  const body = req.body || {};
  const crop_name = typeof body.crop_name === 'string' && body.crop_name.trim().length >= 2 ? body.crop_name.trim() : existing.crop_name;
  const crop_name_kn = typeof body.crop_name_kn === 'string' ? body.crop_name_kn.trim() : existing.crop_name_kn;
  const category = VALID_CATEGORIES.includes(body.category) ? body.category : existing.category;
  const quantity = body.quantity !== undefined && Number(body.quantity) >= 0 ? Number(body.quantity) : existing.quantity;
  const unit = VALID_UNITS.includes(body.unit) ? body.unit : existing.unit;
  const price = body.price !== undefined && Number(body.price) > 0 ? Number(body.price) : existing.price;
  const district = body.district && KARNATAKA_DISTRICTS[body.district] ? body.district : existing.district;
  const village = typeof body.village === 'string' && body.village.trim().length >= 2 ? body.village.trim() : existing.village;
  const harvest_date =
    typeof body.harvest_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.harvest_date)
      ? body.harvest_date
      : existing.harvest_date;
  const status = VALID_STATUSES.includes(body.status) ? body.status : existing.status;
  const description = typeof body.description === 'string' ? body.description.trim() : existing.description;

  const coords = KARNATAKA_DISTRICTS[district] || { lat: existing.latitude, lng: existing.longitude };
  const imageUrl = getImageForCategory(category);

  db.prepare(
    `UPDATE crops SET
      crop_name = ?, crop_name_kn = ?, category = ?, quantity = ?, unit = ?, price = ?,
      district = ?, village = ?, latitude = ?, longitude = ?, harvest_date = ?, status = ?, description = ?, image_url = ?
     WHERE id = ?`
  ).run(
    crop_name,
    crop_name_kn,
    category,
    quantity,
    unit,
    price,
    district,
    village,
    coords.lat,
    coords.lng,
    harvest_date,
    status,
    description,
    imageUrl,
    id
  );

  const updated = db
    .prepare(
      `SELECT c.*, u.name as farmer_name, u.phone as farmer_phone, u.email as farmer_email
       FROM crops c JOIN users u ON u.id = c.farmer_id WHERE c.id = ?`
    )
    .get(id) as unknown as CropRecord;

  res.json({ crop: updated });
});

apiRouter.delete('/crops/:id', requireAuth, requireRole('FARMER', 'ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM crops WHERE id = ?').get(id) as unknown as CropRecord | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Crop listing not found.' });
    return;
  }
  if (req.user!.role !== 'ADMIN' && existing.farmer_id !== req.user!.id) {
    res.status(403).json({ error: 'You can only delete your own crop listings.' });
    return;
  }

  db.prepare('DELETE FROM crops WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ---------------- FAVOURITES ----------------

apiRouter.get('/favourites', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(
      `SELECT c.*, u.name as farmer_name, u.phone as farmer_phone, u.email as farmer_email
       FROM favourites f
       JOIN crops c ON c.id = f.crop_id
       JOIN users u ON u.id = c.farmer_id
       WHERE f.customer_id = ?
       ORDER BY f.created_at DESC`
    )
    .all(req.user!.id) as unknown as CropRecord[];

  res.json({ items: rows.map((r) => ({ ...r, is_favourite: true })) });
});

apiRouter.post('/favourites/:cropId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const cropId = Number(req.params.cropId);
  const crop = db.prepare('SELECT id FROM crops WHERE id = ?').get(cropId);
  if (!crop) {
    res.status(404).json({ error: 'Crop not found' });
    return;
  }
  const existing = db
    .prepare('SELECT id FROM favourites WHERE customer_id = ? AND crop_id = ?')
    .get(req.user!.id, cropId);

  if (existing) {
    db.prepare('DELETE FROM favourites WHERE customer_id = ? AND crop_id = ?').run(req.user!.id, cropId);
    res.json({ is_favourite: false });
  } else {
    db.prepare('INSERT INTO favourites (customer_id, crop_id) VALUES (?, ?)').run(req.user!.id, cropId);
    res.json({ is_favourite: true });
  }
});

// ---------------- MARKETS & PRICE COMPARISON ----------------

apiRouter.get('/markets', (req: AuthenticatedRequest, res: Response) => {
  const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const lat = req.query.lat ? Number(req.query.lat) : null;
  const lng = req.query.lng ? Number(req.query.lng) : null;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'name';

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (district && district !== 'ALL') {
    conditions.push('district = ?');
    params.push(district);
  }
  if (search) {
    conditions.push('(LOWER(name) LIKE ? OR LOWER(name_kn) LIKE ? OR LOWER(district) LIKE ? OR LOWER(address) LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM markets ${whereClause}`).all(...params) as unknown as MarketRecord[];
  const hasCoords = lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng);

  const enriched = rows.map((m) => ({
    ...m,
    distance_km: hasCoords ? haversineKm(lat!, lng!, m.latitude, m.longitude) : null,
  }));

  enriched.sort((a, b) => {
    if (sort === 'distance' && hasCoords) {
      return (a.distance_km ?? 99999) - (b.distance_km ?? 99999);
    }
    return a.name.localeCompare(b.name);
  });

  res.json({ markets: enriched });
});

apiRouter.get('/prices/crops', (_req, res: Response) => {
  const rows = db
    .prepare('SELECT DISTINCT crop_name, category, unit FROM market_prices ORDER BY crop_name ASC')
    .all() as Array<{ crop_name: string; category: string; unit: string }>;
  res.json({ crops: rows });
});

apiRouter.get('/prices/compare', (req: AuthenticatedRequest, res: Response) => {
  const cropName = typeof req.query.crop === 'string' ? req.query.crop.trim() : '';
  const lat = req.query.lat ? Number(req.query.lat) : null;
  const lng = req.query.lng ? Number(req.query.lng) : null;

  if (!cropName) {
    res.status(400).json({ error: 'Please select a crop to compare prices.' });
    return;
  }

  const rows = db
    .prepare(
      `SELECT p.*, m.name as market_name, m.name_kn as market_name_kn, m.district, m.latitude, m.longitude, m.maps_url
       FROM market_prices p
       JOIN markets m ON m.id = p.market_id
       WHERE p.crop_name = ?
       ORDER BY p.modal_price ASC`
    )
    .all(cropName) as unknown as MarketPriceRecord[];

  const hasCoords = lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng);
  const minModal = rows.length > 0 ? Math.min(...rows.map((r) => r.modal_price)) : null;

  const comparisons = rows.map((r) => ({
    ...r,
    is_cheapest: minModal !== null && r.modal_price === minModal,
    distance_km:
      hasCoords && r.latitude !== undefined && r.longitude !== undefined
        ? haversineKm(lat!, lng!, r.latitude, r.longitude)
        : null,
  }));

  res.json({ crop: cropName, comparisons });
});

// ---------------- ADMIN ----------------

apiRouter.get('/admin/stats', requireAuth, requireRole('ADMIN'), (_req: AuthenticatedRequest, res: Response) => {
  const totalUsers = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  const totalFarmers = (db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'FARMER'").get() as { count: number }).count;
  const totalCustomers = (db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'CUSTOMER'").get() as { count: number }).count;
  const totalCrops = (db.prepare('SELECT COUNT(*) as count FROM crops').get() as { count: number }).count;
  const availableCrops = (db.prepare("SELECT COUNT(*) as count FROM crops WHERE status = 'AVAILABLE'").get() as { count: number }).count;
  const totalMarkets = (db.prepare('SELECT COUNT(*) as count FROM markets').get() as { count: number }).count;
  const totalPrices = (db.prepare('SELECT COUNT(*) as count FROM market_prices').get() as { count: number }).count;

  const byCategory = db
    .prepare('SELECT category, COUNT(*) as count FROM crops GROUP BY category ORDER BY count DESC')
    .all() as Array<{ category: string; count: number }>;

  const byDistrict = db
    .prepare('SELECT district, COUNT(*) as count FROM crops GROUP BY district ORDER BY count DESC LIMIT 8')
    .all() as Array<{ district: string; count: number }>;

  res.json({
    stats: {
      totalUsers,
      totalFarmers,
      totalCustomers,
      totalCrops,
      availableCrops,
      totalMarkets,
      totalPrices,
    },
    byCategory,
    byDistrict,
  });
});

apiRouter.get('/admin/users', requireAuth, requireRole('ADMIN'), (_req: AuthenticatedRequest, res: Response) => {
  const rows = db.prepare('SELECT * FROM users ORDER BY id DESC').all() as unknown as UserRecord[];
  res.json({ users: rows.map(toSafeUser) });
});

apiRouter.post('/admin/users', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const { name, email, password, role, phone, district, village } = req.body || {};
  if (!name || !email || !password || password.length < 6) {
    res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required.' });
    return;
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const validRole: UserRole = role === 'ADMIN' || role === 'FARMER' || role === 'CUSTOMER' ? role : 'CUSTOMER';
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'Email already registered.' });
    return;
  }

  const hash = bcrypt.hashSync(String(password), 10);
  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, phone, district, village, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    )
    .run(
      String(name).trim(),
      normalizedEmail,
      hash,
      validRole,
      String(phone || '+91 90000 00000').trim(),
      district && KARNATAKA_DISTRICTS[district] ? district : 'Bengaluru Urban',
      String(village || '').trim()
    );

  const created = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid)) as unknown as UserRecord;
  res.status(201).json({ user: toSafeUser(created) });
});

apiRouter.put('/admin/users/:id', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRecord | undefined;
  if (!existing) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const body = req.body || {};
  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name;
  const role: UserRole = body.role === 'ADMIN' || body.role === 'FARMER' || body.role === 'CUSTOMER' ? body.role : existing.role;
  const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : existing.phone;
  const district = body.district && KARNATAKA_DISTRICTS[body.district] ? body.district : existing.district;
  const village = typeof body.village === 'string' ? body.village.trim() : existing.village;
  const active = body.active !== undefined ? (body.active ? 1 : 0) : existing.active;
  const passwordHash =
    typeof body.password === 'string' && body.password.length >= 6
      ? bcrypt.hashSync(body.password, 10)
      : existing.password_hash;

  db.prepare(
    'UPDATE users SET name = ?, role = ?, phone = ?, district = ?, village = ?, active = ?, password_hash = ? WHERE id = ?'
  ).run(name, role, phone, district, village, active, passwordHash, id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRecord;
  res.json({ user: toSafeUser(updated) });
});

apiRouter.delete('/admin/users/:id', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (id === req.user!.id) {
    res.status(400).json({ error: 'You cannot delete your own active admin account.' });
    return;
  }
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ ok: true });
});

// Admin Markets CRUD
apiRouter.post('/admin/markets', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const { name, name_kn, address, district, market_days, hours, phone, latitude, longitude } = req.body || {};
  if (!name || !address || !district || !KARNATAKA_DISTRICTS[district]) {
    res.status(400).json({ error: 'Market name, address, and valid district are required.' });
    return;
  }
  const coords = KARNATAKA_DISTRICTS[district];
  const lat = latitude !== undefined && !Number.isNaN(Number(latitude)) ? Number(latitude) : coords.lat;
  const lng = longitude !== undefined && !Number.isNaN(Number(longitude)) ? Number(longitude) : coords.lng;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  const result = db
    .prepare(
      `INSERT INTO markets (name, name_kn, address, district, market_days, hours, phone, latitude, longitude, maps_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(name).trim(),
      String(name_kn || '').trim(),
      String(address).trim(),
      district,
      String(market_days || 'Mon - Sat').trim(),
      String(hours || '06:00 AM - 06:00 PM').trim(),
      String(phone || '+91 80 2222 0000').trim(),
      lat,
      lng,
      mapsUrl
    );

  const created = db.prepare('SELECT * FROM markets WHERE id = ?').get(Number(result.lastInsertRowid)) as unknown as MarketRecord;
  res.status(201).json({ market: created });
});

apiRouter.put('/admin/markets/:id', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM markets WHERE id = ?').get(id) as unknown as MarketRecord | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Market not found.' });
    return;
  }

  const b = req.body || {};
  const district = b.district && KARNATAKA_DISTRICTS[b.district] ? b.district : existing.district;
  const lat = b.latitude !== undefined && !Number.isNaN(Number(b.latitude)) ? Number(b.latitude) : existing.latitude;
  const lng = b.longitude !== undefined && !Number.isNaN(Number(b.longitude)) ? Number(b.longitude) : existing.longitude;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  db.prepare(
    `UPDATE markets SET name = ?, name_kn = ?, address = ?, district = ?, market_days = ?, hours = ?, phone = ?, latitude = ?, longitude = ?, maps_url = ?
     WHERE id = ?`
  ).run(
    typeof b.name === 'string' && b.name.trim() ? b.name.trim() : existing.name,
    typeof b.name_kn === 'string' ? b.name_kn.trim() : existing.name_kn,
    typeof b.address === 'string' && b.address.trim() ? b.address.trim() : existing.address,
    district,
    typeof b.market_days === 'string' && b.market_days.trim() ? b.market_days.trim() : existing.market_days,
    typeof b.hours === 'string' && b.hours.trim() ? b.hours.trim() : existing.hours,
    typeof b.phone === 'string' && b.phone.trim() ? b.phone.trim() : existing.phone,
    lat,
    lng,
    mapsUrl,
    id
  );

  const updated = db.prepare('SELECT * FROM markets WHERE id = ?').get(id) as unknown as MarketRecord;
  res.json({ market: updated });
});

apiRouter.delete('/admin/markets/:id', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM markets WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Market not found.' });
    return;
  }
  res.json({ ok: true });
});

// Admin Prices CRUD
apiRouter.get('/admin/prices', requireAuth, requireRole('ADMIN'), (_req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(
      `SELECT p.*, m.name as market_name, m.district
       FROM market_prices p
       JOIN markets m ON m.id = p.market_id
       ORDER BY p.id DESC`
    )
    .all() as unknown as MarketPriceRecord[];
  res.json({ prices: rows });
});

apiRouter.post('/admin/prices', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const { market_id, crop_name, category, min_price, max_price, modal_price, unit, recorded_date } = req.body || {};
  const mId = Number(market_id);
  const market = db.prepare('SELECT id FROM markets WHERE id = ?').get(mId);
  if (!market) {
    res.status(400).json({ error: 'Valid market is required.' });
    return;
  }
  if (!crop_name || Number(modal_price) <= 0) {
    res.status(400).json({ error: 'Crop name and valid modal price are required.' });
    return;
  }

  const minP = Number(min_price) > 0 ? Number(min_price) : Number(modal_price);
  const maxP = Number(max_price) >= minP ? Number(max_price) : Number(modal_price);
  const modalP = Number(modal_price);
  const safeDate =
    typeof recorded_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(recorded_date)
      ? recorded_date
      : new Date().toISOString().slice(0, 10);

  const result = db
    .prepare(
      `INSERT INTO market_prices (market_id, crop_name, category, min_price, max_price, modal_price, unit, recorded_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      mId,
      String(crop_name).trim(),
      String(category || 'Vegetables').trim(),
      minP,
      maxP,
      modalP,
      String(unit || 'kg').trim(),
      safeDate
    );

  const created = db
    .prepare(
      `SELECT p.*, m.name as market_name, m.district
       FROM market_prices p JOIN markets m ON m.id = p.market_id WHERE p.id = ?`
    )
    .get(Number(result.lastInsertRowid)) as unknown as MarketPriceRecord;
  res.status(201).json({ price: created });
});

apiRouter.put('/admin/prices/:id', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM market_prices WHERE id = ?').get(id) as unknown as MarketPriceRecord | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Price record not found.' });
    return;
  }

  const b = req.body || {};
  db.prepare(
    `UPDATE market_prices
     SET market_id = ?, crop_name = ?, category = ?, min_price = ?, max_price = ?, modal_price = ?, unit = ?, recorded_date = ?
     WHERE id = ?`
  ).run(
    b.market_id ? Number(b.market_id) : existing.market_id,
    typeof b.crop_name === 'string' && b.crop_name.trim() ? b.crop_name.trim() : existing.crop_name,
    typeof b.category === 'string' && b.category.trim() ? b.category.trim() : existing.category,
    b.min_price !== undefined ? Number(b.min_price) : existing.min_price,
    b.max_price !== undefined ? Number(b.max_price) : existing.max_price,
    b.modal_price !== undefined ? Number(b.modal_price) : existing.modal_price,
    typeof b.unit === 'string' && b.unit.trim() ? b.unit.trim() : existing.unit,
    typeof b.recorded_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.recorded_date)
      ? b.recorded_date
      : existing.recorded_date,
    id
  );

  const updated = db
    .prepare(
      `SELECT p.*, m.name as market_name, m.district
       FROM market_prices p JOIN markets m ON m.id = p.market_id WHERE p.id = ?`
    )
    .get(id) as unknown as MarketPriceRecord;
  res.json({ price: updated });
});

apiRouter.delete('/admin/prices/:id', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM market_prices WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Price record not found.' });
    return;
  }
  res.json({ ok: true });
});
