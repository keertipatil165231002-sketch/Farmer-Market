import bcrypt from 'bcryptjs';
import type { InStatement } from '@libsql/client';
import { db, executeSql, KARNATAKA_DISTRICTS, queryOne } from './db.ts';

const IMAGE_BY_CATEGORY: Record<string, string> = {
  Vegetables: '/src/assets/images/crop_vegetables_1796297697387.jpg',
  'Grains & Millets': '/src/assets/images/crop_grains_millets_1796297698483.jpg',
  Pulses: '/src/assets/images/crop_grains_millets_1796297698483.jpg',
  Oilseeds: '/src/assets/images/crop_grains_millets_1796297698483.jpg',
  Fruits: '/src/assets/images/crop_fruits_1796297697849.jpg',
  'Spices & Coffee': '/src/assets/images/crop_spices_coffee_1796297697658.jpg',
};

export function getImageForCategory(category: string): string {
  return IMAGE_BY_CATEGORY[category] || '/src/assets/images/crop_vegetables_1796297697387.jpg';
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  const userCountRow = await queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users');
  if (Number(userCountRow?.count ?? 0) > 0) {
    return;
  }

  const insertUserSql = `
    INSERT INTO users (name, email, password_hash, role, phone, district, village, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `;

  const adminHash = bcrypt.hashSync('Admin@123', 10);
  const farmerHash = bcrypt.hashSync('Farmer@123', 10);
  const customerHash = bcrypt.hashSync('Customer@123', 10);

  // 1 Admin
  await executeSql(insertUserSql, [
    'Karnataka Market Admin',
    'admin@farmermarket.com',
    adminHash,
    'ADMIN',
    '+91 80 2221 4455',
    'Bengaluru Urban',
    'KR Market Circle',
  ]);

  // 5 Farmers across Karnataka
  const farmers = [
    {
      name: 'Ramesh Gowda',
      email: 'ramesh.gowda@farmermarket.com',
      phone: '+91 98451 22310',
      district: 'Mandya',
      village: 'Maddur',
    },
    {
      name: 'Lakshmi Devi',
      email: 'lakshmi.devi@farmermarket.com',
      phone: '+91 94482 33190',
      district: 'Kolar',
      village: 'Malur',
    },
    {
      name: 'Basavaraj Patil',
      email: 'basavaraj.patil@farmermarket.com',
      phone: '+91 99004 71209',
      district: 'Haveri',
      village: 'Byadagi',
    },
    {
      name: 'Manjunath Naik',
      email: 'manjunath.naik@farmermarket.com',
      phone: '+91 97410 55821',
      district: 'Hassan',
      village: 'Arsikere',
    },
    {
      name: 'Kavitha Hegde',
      email: 'kavitha.hegde@farmermarket.com',
      phone: '+91 94801 88412',
      district: 'Kodagu',
      village: 'Madikeri',
    },
  ];

  const farmerRes = await db.batch(
    farmers.map((f) => ({
      sql: insertUserSql,
      args: [f.name, f.email, farmerHash, 'FARMER', f.phone, f.district, f.village],
    })),
    'write'
  );
  const farmerIds = farmerRes.map((r) => Number(r.lastInsertRowid));

  // 3 Customers
  const customers = [
    {
      name: 'Ananya Rao',
      email: 'ananya.rao@farmermarket.com',
      phone: '+91 98860 11223',
      district: 'Bengaluru Urban',
      village: 'Jayanagar',
    },
    {
      name: 'Karthik Sharma',
      email: 'karthik.sharma@farmermarket.com',
      phone: '+91 97312 44556',
      district: 'Mysuru',
      village: 'Gokulam',
    },
    {
      name: 'Priya Kulkarni',
      email: 'priya.kulkarni@farmermarket.com',
      phone: '+91 96114 77889',
      district: 'Dharwad',
      village: 'Vidyanagar',
    },
  ];

  const customerRes = await db.batch(
    customers.map((c) => ({
      sql: insertUserSql,
      args: [c.name, c.email, customerHash, 'CUSTOMER', c.phone, c.district, c.village],
    })),
    'write'
  );
  const customerIds = customerRes.map((r) => Number(r.lastInsertRowid));

  // 28 Seeded Crops across Karnataka districts
  const insertCropSql = `
    INSERT INTO crops (
      farmer_id, crop_name, crop_name_kn, category, quantity, unit, price,
      district, village, latitude, longitude, harvest_date, status, description, image_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const cropsData = [
    [0, 'Nati Tomato', 'ನಾಟಿ ಟೊಮೆಟೊ', 'Vegetables', 420, 'kg', 24, 'Kolar', 'Malur', '2026-12-01', 'AVAILABLE', 'Sun-ripened Malur Nati tomatoes harvested at dawn.'],
    [1, 'Hybrid Tomato', 'ಹೈಬ್ರಿಡ್ ಟೊಮೆಟೊ', 'Vegetables', 650, 'kg', 20, 'Kolar', 'Mulbagal', '2026-12-02', 'AVAILABLE', 'Firm grade-A tomatoes packed in ventilated crates.'],
    [0, 'Red Onion', 'ಕೆಂಪು ಈರುಳ್ಳಿ', 'Vegetables', 800, 'kg', 34, 'Davanagere', 'Harihar', '2026-11-28', 'AVAILABLE', 'Dry-cured red onions with long shelf life.'],
    [3, 'Hassan Potato', 'ಹಾಸನ ಆಲೂಗಡ್ಡೆ', 'Vegetables', 500, 'kg', 28, 'Hassan', 'Belur', '2026-11-29', 'AVAILABLE', 'Clean red-soil potatoes graded for wholesale and retail.'],
    [1, 'Green Chilli (Guntur)', 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ', 'Vegetables', 180, 'kg', 48, 'Kolar', 'Bangarpet', '2026-12-02', 'AVAILABLE', 'Crisp pungent green chillies picked fresh daily.'],
    [0, 'Ridge Gourd (Heerekayi)', 'ಹೀರೆಕಾಯಿ', 'Vegetables', 140, 'kg', 32, 'Mandya', 'Maddur', '2026-12-02', 'AVAILABLE', 'Tender green ridge gourd from irrigated Cauvery belt farms.'],
    [1, 'Okra (Bendekayi)', 'ಬೆಂಡೆಕಾಯಿ', 'Vegetables', 160, 'kg', 36, 'Bengaluru Rural', 'Devanahalli', '2026-12-03', 'AVAILABLE', 'Young tender ladies finger harvested this morning.'],
    [3, 'Nanjangud Rasabale Banana', 'ನಂಜನಗೂಡು ರಸಬಾಳೆ', 'Fruits', 95, 'dozen', 75, 'Mysuru', 'Nanjangud', '2026-12-01', 'AVAILABLE', 'Authentic GI-tagged Nanjangud Rasabale bananas, naturally ripened.'],
    [0, 'Yelakki Banana', 'ಏಲಕ್ಕಿ ಬಾಳೆಹಣ್ಣು', 'Fruits', 120, 'kg', 62, 'Mandya', 'Srirangapatna', '2026-12-02', 'AVAILABLE', 'Sweet fragrant Yelakki bananas direct from farm orchard.'],
    [1, 'Alphonso Mango (Badami)', 'ಬಾದಾಮಿ ಮಾವು', 'Fruits', 240, 'kg', 110, 'Ramanagara', 'Channapatna', '2026-11-30', 'LOW_STOCK', 'Carbide-free golden Badami mangoes wrapped in paddy straw.'],
    [2, 'Bhagwa Pomegranate', 'ದಾಳಿಂಬೆ ಹಣ್ಣು', 'Fruits', 210, 'kg', 135, 'Ballari', 'Hospet', '2026-11-27', 'AVAILABLE', 'Deep ruby Bhagwa pomegranates, juicy sweet arils.'],
    [4, 'Coorg Mandarin Orange', 'ಕೊಡಗು ಕಿತ್ತಳೆ', 'Fruits', 150, 'kg', 85, 'Kodagu', 'Gonikoppal', '2026-12-01', 'AVAILABLE', 'Loose-jacket sweet Coorg oranges from shade-grown estates.'],
    [0, 'Finger Millet (Ragi)', 'ರಾಗಿ', 'Grains & Millets', 18, 'quintal', 3850, 'Mandya', 'Pandavapura', '2026-11-20', 'AVAILABLE', 'Cleaned rain-fed Indaf-8 Ragi ready for milling.'],
    [3, 'Sona Masoori Raw Rice', 'ಸೋನಾ ಮಸೂರಿ ಅಕ್ಕಿ', 'Grains & Millets', 25, 'quintal', 5400, 'Davanagere', 'Channagiri', '2026-11-18', 'AVAILABLE', '12-month aged Bhadra command Sona Masoori rice.'],
    [2, 'Jowar (Sorghum)', 'ಜೋಳ', 'Grains & Millets', 12, 'quintal', 3400, 'Dharwad', 'Kundgol', '2026-11-22', 'AVAILABLE', 'White Maldandi Jowar ideal for rotis and bhakri.'],
    [3, 'Little Millet (Saame)', 'ಸಾಮೆ', 'Grains & Millets', 400, 'kg', 92, 'Tumakuru', 'Sira', '2026-11-25', 'AVAILABLE', 'Unpolished organic Saame millet processed at village mill.'],
    [2, 'Kalaburagi Toor Dal', 'ತೊಗರಿ ಬೇಳೆ', 'Pulses', 600, 'kg', 128, 'Kalaburagi', 'Chittapur', '2026-11-21', 'AVAILABLE', 'GI-tagged Kalaburagi red gram Toor Dal, unpolished.'],
    [2, 'Green Gram (Hesaru Kalu)', 'ಹೆಸರು ಕಾಳು', 'Pulses', 350, 'kg', 105, 'Belagavi', 'Bailhongal', '2026-11-24', 'AVAILABLE', 'Whole green gram rich in protein, sun-dried cleanly.'],
    [3, 'Horse Gram (Huruli)', 'ಹುರುಳಿ ಕಾಳು', 'Pulses', 280, 'kg', 68, 'Hassan', 'Channarayapatna', '2026-11-26', 'AVAILABLE', 'Traditional brown Huruli from dryland Hassan farms.'],
    [2, 'Byadagi Dry Red Chilli', 'ಬ್ಯಾಡಗಿ ಮೆಣಸಿನಕಾಯಿ', 'Spices & Coffee', 300, 'kg', 290, 'Haveri', 'Byadagi', '2026-11-19', 'AVAILABLE', 'Deep crimson Byadagi Dabbi chillies with rich natural colour.'],
    [4, 'Coorg Arabica Coffee', 'ಕೊಡಗು ಅರೇಬಿಕಾ ಕಾಫಿ', 'Spices & Coffee', 180, 'kg', 460, 'Kodagu', 'Madikeri', '2026-11-25', 'AVAILABLE', 'Shade-grown single-estate washed Arabica parchment & beans.'],
    [4, 'Sakleshpur Green Cardamom', 'ಏಲಕ್ಕಿ', 'Spices & Coffee', 45, 'kg', 1850, 'Hassan', 'Sakleshpur', '2026-11-28', 'LOW_STOCK', 'Bold 8mm aromatic Western Ghats green cardamom pods.'],
    [4, 'Malnad Black Pepper', 'ಕಾಳು ಮೆಣಸು', 'Spices & Coffee', 110, 'kg', 640, 'Shivamogga', 'Thirthahalli', '2026-11-23', 'AVAILABLE', 'Sun-dried bold Tellicherry-grade black peppercorn.'],
    [3, 'Tiptur Copra (Dry Coconut)', 'ತಿಪಟೂರು ಕೊಬ್ಬರಿ', 'Oilseeds', 520, 'kg', 155, 'Tumakuru', 'Tiptur', '2026-11-27', 'AVAILABLE', 'High-oil-content sun-dried Tiptur ball copra.'],
    [2, 'Groundnut Pods (Shenga)', 'ಶೇಂಗಾ ಕಾಯಿ', 'Oilseeds', 450, 'kg', 82, 'Belagavi', 'Gokak', '2026-11-29', 'AVAILABLE', 'Bold-seeded groundnut pods from sandy loam fields.'],
    [0, 'Fresh Tender Coconut', 'ಎಳನೀರು', 'Fruits', 320, 'dozen', 360, 'Mandya', 'Maddur', '2026-12-03', 'AVAILABLE', 'Sweet Maddur green tender coconuts harvested daily.'],
    [1, 'Chikkaballapur Grapes', 'ದ್ರಾಕ್ಷಿ', 'Fruits', 190, 'kg', 95, 'Chikkaballapur', 'Nandi', '2026-12-01', 'AVAILABLE', 'Crisp Bangalore Blue & seedless green grapes.'],
    [4, 'Udupi Mattu Gulla Brinjal', 'ಮಟ್ಟು ಗುಳ್ಳ ಬದನೆ', 'Vegetables', 90, 'kg', 78, 'Udupi', 'Kaup', '2026-12-02', 'LOW_STOCK', 'GI-tagged coastal green Mattu Gulla brinjal.'],
  ] as const;

  const cropStatements: InStatement[] = cropsData.map((row) => {
    const [farmerIdx, name, nameKn, cat, qty, unit, price, district, village, harvestDate, status, desc] = row;
    const coords = KARNATAKA_DISTRICTS[district] || { lat: 12.9716, lng: 77.5946 };
    const latOffset = ((name.length % 7) - 3) * 0.025;
    const lngOffset = ((village.length % 7) - 3) * 0.025;
    return {
      sql: insertCropSql,
      args: [
        farmerIds[farmerIdx],
        name,
        nameKn,
        cat,
        qty,
        unit,
        price,
        district,
        village,
        Number((coords.lat + latOffset).toFixed(4)),
        Number((coords.lng + lngOffset).toFixed(4)),
        harvestDate,
        status,
        desc,
        getImageForCategory(cat),
      ],
    };
  });

  const cropRes = await db.batch(cropStatements, 'write');
  const cropIds = cropRes.map((r) => Number(r.lastInsertRowid));

  // 12 Karnataka APMC & Local Markets
  const insertMarketSql = `
    INSERT INTO markets (name, name_kn, address, district, market_days, hours, phone, latitude, longitude, maps_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const marketsData = [
    ['Yeshwanthpur APMC Market', 'ಯಶವಂತಪುರ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ', 'APMC Yard, Tumkur Road, Yeshwanthpur, Bengaluru 560022', 'Bengaluru Urban', 'Mon - Sat', '05:30 AM - 07:30 PM', '+91 80 2337 1451', 13.0285, 77.5409],
    ['Kolar APMC Tomato Market', 'ಕೋಲಾರ ಎಪಿಎಂಸಿ ಟೊಮೆಟೊ ಮಾರುಕಟ್ಟೆ', 'NH 75 Bypass, APMC Yard, Kolar 563101', 'Kolar', 'Daily (Sun half-day)', '05:00 AM - 04:00 PM', '+91 8152 222 104', 13.1367, 78.1292],
    ['Mysuru Bandipalya APMC', 'ಮೈಸೂರು ಬಂಡಿಪಾಳ್ಯ ಎಪಿಎಂಸಿ', 'Nanjangud Road, Bandipalya, Mysuru 570025', 'Mysuru', 'Mon - Sat', '06:00 AM - 06:00 PM', '+91 821 259 7120', 12.2485, 76.6476],
    ['Mandya APMC Market Yard', 'ಮಂಡ್ಯ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ', 'MC Road, Sugar Town, Mandya 571401', 'Mandya', 'Mon - Sat', '06:00 AM - 05:30 PM', '+91 8232 224 318', 12.5223, 76.8975],
    ['Hassan APMC Mandi', 'ಹಾಸನ ಎಪಿಎಂಸಿ ಮಂಡಿ', 'BM Road, Industrial Area, Hassan 573201', 'Hassan', 'Mon - Sat', '06:30 AM - 06:00 PM', '+91 8172 268 410', 13.0072, 76.1032],
    ['Byadagi Chilli APMC Market', 'ಬ್ಯಾಡಗಿ ಮೆಣಸಿನಕಾಯಿ ಮಾರುಕಟ್ಟೆ', 'APMC Yard, Station Road, Byadagi, Haveri 581106', 'Haveri', 'Mon & Thu (Auction)', '07:00 AM - 05:00 PM', '+91 8375 228 234', 14.6774, 75.4893],
    ['Hubballi Amargol APMC', 'ಹುಬ್ಬಳ್ಳಿ ಅಮರಗೋಳ ಎಪಿಎಂಸಿ', 'PB Road, Amargol, Hubballi, Dharwad 580025', 'Dharwad', 'Mon - Sat', '06:00 AM - 06:30 PM', '+91 836 222 4910', 15.3982, 75.0872],
    ['Belagavi APMC Yard', 'ಬೆಳಗಾವಿ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ', 'Kangrali BK, PB Road, Belagavi 590010', 'Belagavi', 'Mon - Sat', '06:00 AM - 06:00 PM', '+91 831 247 1822', 15.8879, 74.5131],
    ['Shivamogga APMC Market', 'ಶಿವಮೊಗ್ಗ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ', 'Sagar Road, APMC Yard, Shivamogga 577204', 'Shivamogga', 'Mon - Sat', '06:30 AM - 05:30 PM', '+91 8182 250 112', 13.9436, 75.5523],
    ['Tumakuru APMC Yard', 'ತುಮಕೂರು ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ', 'Batawadi, NH 48, Tumakuru 572103', 'Tumakuru', 'Mon - Sat', '06:00 AM - 06:00 PM', '+91 816 228 1904', 13.3212, 77.1244],
    ['Davanagere APMC Yard', 'ದಾವಣಗೆರೆ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ', 'PB Road, APMC Yard, Davanagere 577002', 'Davanagere', 'Mon - Sat', '06:30 AM - 05:30 PM', '+91 8192 230 741', 14.4665, 75.9242],
    ['Kalaburagi Tur Dal APMC', 'ಕಲಬುರಗಿ ತೊಗರಿ ಎಪಿಎಂಸಿ', 'Nehru Gunj, APMC Yard, Kalaburagi 585104', 'Kalaburagi', 'Mon - Sat', '07:00 AM - 05:30 PM', '+91 8472 221 633', 17.3401, 76.8414],
  ] as const;

  const marketRes = await db.batch(
    marketsData.map((m) => {
      const [name, nameKn, address, district, days, hours, phone, lat, lng] = m;
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
      return {
        sql: insertMarketSql,
        args: [name, nameKn, address, district, days, hours, phone, lat, lng, mapsUrl],
      };
    }),
    'write'
  );
  const marketIds = marketRes.map((r) => Number(r.lastInsertRowid));

  // 72 Market Price Records (9 staple crops x 8 markets each = 72 records)
  const insertPriceSql = `
    INSERT INTO market_prices (market_id, crop_name, category, min_price, max_price, modal_price, unit, recorded_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const priceMatrix: Array<{
    crop: string;
    category: string;
    unit: string;
    entries: Array<[number, number, number, number]>;
  }> = [
    {
      crop: 'Tomato',
      category: 'Vegetables',
      unit: 'kg',
      entries: [
        [1, 14, 22, 18],
        [3, 18, 25, 21],
        [2, 20, 28, 24],
        [0, 22, 32, 27],
        [4, 19, 27, 23],
        [9, 20, 28, 24],
        [6, 24, 34, 29],
        [7, 25, 36, 30],
      ],
    },
    {
      crop: 'Red Onion',
      category: 'Vegetables',
      unit: 'kg',
      entries: [
        [10, 24, 32, 28],
        [6, 26, 35, 30],
        [7, 27, 36, 31],
        [5, 25, 33, 29],
        [0, 32, 42, 37],
        [2, 30, 39, 34],
        [3, 29, 38, 33],
        [11, 28, 37, 32],
      ],
    },
    {
      crop: 'Potato',
      category: 'Vegetables',
      unit: 'kg',
      entries: [
        [4, 21, 28, 24],
        [3, 24, 31, 27],
        [2, 25, 32, 28],
        [0, 27, 36, 31],
        [9, 25, 33, 29],
        [8, 26, 34, 30],
        [6, 28, 36, 32],
        [7, 29, 38, 33],
      ],
    },
    {
      crop: 'Finger Millet (Ragi)',
      category: 'Grains & Millets',
      unit: 'quintal',
      entries: [
        [3, 3550, 3950, 3750],
        [9, 3600, 4050, 3820],
        [4, 3650, 4100, 3880],
        [2, 3700, 4150, 3920],
        [0, 3850, 4350, 4100],
        [1, 3720, 4120, 3900],
        [8, 3780, 4200, 3980],
        [10, 3750, 4180, 3950],
      ],
    },
    {
      crop: 'Sona Masoori Rice',
      category: 'Grains & Millets',
      unit: 'quintal',
      entries: [
        [10, 4900, 5500, 5200],
        [8, 5000, 5600, 5300],
        [3, 5150, 5750, 5450],
        [2, 5200, 5800, 5500],
        [0, 5400, 6100, 5750],
        [6, 5250, 5850, 5550],
        [9, 5180, 5780, 5480],
        [11, 5300, 5950, 5620],
      ],
    },
    {
      crop: 'Toor Dal',
      category: 'Pulses',
      unit: 'kg',
      entries: [
        [11, 114, 130, 122],
        [6, 122, 138, 130],
        [7, 124, 140, 132],
        [10, 120, 136, 128],
        [0, 130, 148, 139],
        [2, 128, 144, 136],
        [3, 127, 143, 135],
        [9, 125, 142, 134],
      ],
    },
    {
      crop: 'Byadagi Chilli',
      category: 'Spices & Coffee',
      unit: 'kg',
      entries: [
        [5, 250, 320, 280],
        [6, 270, 340, 305],
        [10, 275, 345, 310],
        [7, 285, 355, 320],
        [8, 290, 360, 325],
        [0, 315, 390, 350],
        [2, 305, 375, 340],
        [4, 300, 370, 335],
      ],
    },
    {
      crop: 'Yelakki Banana',
      category: 'Fruits',
      unit: 'kg',
      entries: [
        [2, 48, 62, 55],
        [3, 50, 64, 57],
        [4, 52, 66, 59],
        [0, 58, 76, 67],
        [1, 54, 68, 61],
        [9, 55, 70, 62],
        [8, 56, 72, 64],
        [6, 62, 78, 70],
      ],
    },
    {
      crop: 'Green Chilli',
      category: 'Vegetables',
      unit: 'kg',
      entries: [
        [1, 36, 48, 42],
        [5, 38, 50, 44],
        [10, 40, 52, 46],
        [3, 42, 54, 48],
        [2, 43, 56, 49],
        [0, 48, 64, 56],
        [6, 44, 58, 51],
        [7, 46, 60, 53],
      ],
    },
  ];

  const priceStatements: InStatement[] = [];
  for (const group of priceMatrix) {
    for (const [mIdx, minP, maxP, modalP] of group.entries) {
      priceStatements.push({
        sql: insertPriceSql,
        args: [marketIds[mIdx], group.crop, group.category, minP, maxP, modalP, group.unit, '2026-12-03'],
      });
    }
  }
  await db.batch(priceStatements, 'write');

  // Seed 2 initial favourites for the first customer
  await db.batch(
    [
      {
        sql: 'INSERT OR IGNORE INTO favourites (customer_id, crop_id) VALUES (?, ?)',
        args: [customerIds[0], cropIds[0]],
      },
      {
        sql: 'INSERT OR IGNORE INTO favourites (customer_id, crop_id) VALUES (?, ?)',
        args: [customerIds[0], cropIds[7]],
      },
    ],
    'write'
  );
}
