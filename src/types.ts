export type UserRole = 'FARMER' | 'CUSTOMER' | 'ADMIN';
export type Language = 'en' | 'kn';

export type CropCategory =
  | 'Vegetables'
  | 'Fruits'
  | 'Grains & Millets'
  | 'Pulses'
  | 'Spices & Coffee'
  | 'Oilseeds';

export type CropUnit = 'kg' | 'quintal' | 'dozen' | 'bundle' | 'crate';
export type CropStatus = 'AVAILABLE' | 'LOW_STOCK' | 'SOLD_OUT';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  district: string;
  village: string;
  active: boolean;
  created_at: string;
}

export interface DistrictCoord {
  name: string;
  lat: number;
  lng: number;
}

export interface Crop {
  id: number;
  farmer_id: number;
  crop_name: string;
  crop_name_kn: string;
  category: CropCategory;
  quantity: number;
  unit: CropUnit;
  price: number;
  district: string;
  village: string;
  latitude: number;
  longitude: number;
  harvest_date: string;
  status: CropStatus;
  description: string;
  image_url: string;
  created_at: string;
  farmer_name?: string;
  farmer_phone?: string;
  farmer_email?: string;
  is_favourite?: boolean;
  distance_km?: number | null;
}

export interface Market {
  id: number;
  name: string;
  name_kn: string;
  address: string;
  district: string;
  market_days: string;
  hours: string;
  phone: string;
  latitude: number;
  longitude: number;
  maps_url: string;
  distance_km?: number | null;
}

export interface MarketPriceComparison {
  id: number;
  market_id: number;
  crop_name: string;
  category: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  unit: string;
  recorded_date: string;
  market_name: string;
  market_name_kn: string;
  district: string;
  latitude: number;
  longitude: number;
  maps_url: string;
  is_cheapest: boolean;
  distance_km: number | null;
}

export interface AdminStats {
  totalUsers: number;
  totalFarmers: number;
  totalCustomers: number;
  totalCrops: number;
  availableCrops: number;
  totalMarkets: number;
  totalPrices: number;
}

export type AppView =
  | 'home'
  | 'crops'
  | 'crop-detail'
  | 'compare'
  | 'markets'
  | 'favourites'
  | 'farmer-dashboard'
  | 'admin-dashboard'
  | 'login'
  | 'register';
