import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { translateCategory, translateDistrict, translateStatus, translateUnit } from '../i18n/translations.ts';
import type { Crop, CropCategory, CropStatus, CropUnit } from '../types.ts';

const CATEGORIES: CropCategory[] = [
  'Vegetables',
  'Fruits',
  'Grains & Millets',
  'Pulses',
  'Spices & Coffee',
  'Oilseeds',
];
const UNITS: CropUnit[] = ['kg', 'quintal', 'dozen', 'bundle', 'crate'];
const STATUSES: CropStatus[] = ['AVAILABLE', 'LOW_STOCK', 'SOLD_OUT'];

export const FarmerDashboardPage: React.FC = () => {
  const { lang, t, user, districts, apiFetch, navigate, notify } = useApp();
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [cropName, setCropName] = useState('');
  const [cropNameKn, setCropNameKn] = useState('');
  const [category, setCategory] = useState<CropCategory>('Vegetables');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<CropUnit>('kg');
  const [price, setPrice] = useState('');
  const [district, setDistrict] = useState(user?.district || 'Mandya');
  const [village, setVillage] = useState(user?.village || '');
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<CropStatus>('AVAILABLE');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMyCrops = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ items: Crop[] }>(`/api/crops?farmerId=${user.id}&limit=100`);
      setCrops(res.items);
    } catch {
      setCrops([]);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, user]);

  useEffect(() => {
    loadMyCrops();
  }, [loadMyCrops]);

  if (!user || (user.role !== 'FARMER' && user.role !== 'ADMIN')) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-12 text-center">
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10">
          <p className="text-lg font-semibold text-[#2A211B]">{t('loginTitle')}</p>
          <button
            type="button"
            onClick={() => navigate('login')}
            className="mt-4 px-6 py-3 rounded-xl bg-[#2E7D32] text-white font-semibold cursor-pointer"
          >
            {t('signIn')}
          </button>
        </div>
      </div>
    );
  }

  const openAddForm = () => {
    setEditingId(null);
    setCropName('');
    setCropNameKn('');
    setCategory('Vegetables');
    setQuantity('');
    setUnit('kg');
    setPrice('');
    setDistrict(user.district || 'Mandya');
    setVillage(user.village || '');
    setHarvestDate(new Date().toISOString().slice(0, 10));
    setStatus('AVAILABLE');
    setDescription('');
    setShowForm(true);
  };

  const openEditForm = (crop: Crop) => {
    setEditingId(crop.id);
    setCropName(crop.crop_name);
    setCropNameKn(crop.crop_name_kn || '');
    setCategory(crop.category);
    setQuantity(String(crop.quantity));
    setUnit(crop.unit);
    setPrice(String(crop.price));
    setDistrict(crop.district);
    setVillage(crop.village);
    setHarvestDate(crop.harvest_date);
    setStatus(crop.status);
    setDescription(crop.description || '');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        crop_name: cropName,
        crop_name_kn: cropNameKn,
        category,
        quantity: Number(quantity),
        unit,
        price: Number(price),
        district,
        village,
        harvest_date: harvestDate,
        status,
        description,
      };
      if (editingId) {
        await apiFetch(`/api/crops/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify(t('updateListingBtn'));
      } else {
        await apiFetch('/api/crops', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify(t('saveListingBtn'));
      }
      setShowForm(false);
      await loadMyCrops();
    } catch (err) {
      notify(err instanceof Error ? err.message : t('errorGeneric'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (crop: Crop) => {
    const nextStatus: CropStatus = crop.status === 'AVAILABLE' ? 'SOLD_OUT' : 'AVAILABLE';
    try {
      await apiFetch(`/api/crops/${crop.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadMyCrops();
    } catch (err) {
      notify(err instanceof Error ? err.message : t('errorGeneric'), 'error');
    }
  };

  const handleDelete = async (cropId: number) => {
    try {
      await apiFetch(`/api/crops/${cropId}`, { method: 'DELETE' });
      setCrops((prev) => prev.filter((c) => c.id !== cropId));
      notify(t('deleteBtn'));
    } catch (err) {
      notify(err instanceof Error ? err.message : t('errorGeneric'), 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
      {/* Header + Big Add Button */}
      <div className="bg-white rounded-3xl border border-[#E5DEC9] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#6D4C41]">
            {user.name} · {translateDistrict(user.district, lang)}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2A211B] mt-1">{t('farmerDashTitle')}</h1>
          <p className="text-sm sm:text-base text-[#5A4A42] mt-1">{t('farmerDashSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="px-6 py-4 rounded-2xl bg-[#2E7D32] text-white font-bold text-base hover:bg-[#256628] transition-colors inline-flex items-center justify-center gap-2 min-h-[52px] whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
        >
          <Plus className="w-5 h-5" />
          {t('addNewCropBtn').replace(/^\+\s*/, '')}
        </button>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form onSubmit={handleSave} className="bg-white rounded-3xl border-2 border-[#2E7D32]/40 p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-bold text-[#2A211B]">
            {editingId ? t('editCropTitle') : t('addCropTitle')}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('cropNameLabel')} *</label>
              <input
                type="text"
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="e.g. Nati Tomato"
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base min-h-[48px]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('cropNameKnLabel')}</label>
              <input
                type="text"
                value={cropNameKn}
                onChange={(e) => setCropNameKn(e.target.value)}
                placeholder="ಉದಾ: ನಾಟಿ ಟೊಮೆಟೊ"
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base min-h-[48px]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('categoryLabel')} *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CropCategory)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base min-h-[48px]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {translateCategory(c, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('quantityLabel')} *</label>
              <input
                type="number"
                required
                min="1"
                step="0.5"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base font-mono tabular-nums min-h-[48px]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('unitLabel')} *</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as CropUnit)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base min-h-[48px]"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {translateUnit(u, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('priceLabel')} *</label>
              <input
                type="number"
                required
                min="1"
                step="0.5"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base font-mono tabular-nums min-h-[48px]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('districtLabel')} *</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base min-h-[48px]"
              >
                {districts.map((d) => (
                  <option key={d.name} value={d.name}>
                    {translateDistrict(d.name, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('villageLabel')} *</label>
              <input
                type="text"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base min-h-[48px]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('harvestDateLabel')} *</label>
              <input
                type="date"
                required
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base font-mono min-h-[48px]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('statusLabel')}</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CropStatus)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base min-h-[48px]"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {translateStatus(s, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('descriptionLabel')}</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base min-h-[48px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-7 py-3.5 rounded-xl bg-[#2E7D32] text-white font-bold text-base hover:bg-[#256628] min-h-[48px] cursor-pointer"
            >
              {saving ? t('loadingText') : editingId ? t('updateListingBtn') : t('saveListingBtn')}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-6 py-3.5 rounded-xl border border-[#D7CEB8] text-[#5A4A42] font-semibold text-base hover:bg-[#FAF7F0] min-h-[48px] cursor-pointer"
            >
              {t('cancelBtn')}
            </button>
          </div>
        </form>
      )}

      {/* Farmer's Listings */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-[#2A211B]">
          {t('myActiveListings')} ({crops.length})
        </h2>

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#E5DEC9] h-48 animate-pulse" />
        ) : crops.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10 text-center">
            <p className="text-base text-[#5A4A42]">{t('noFarmerCrops')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {crops.map((crop) => (
              <div
                key={crop.id}
                className="bg-white rounded-2xl border border-[#E5DEC9] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-[#6D4C41]">
                    {translateCategory(crop.category, lang)} · {translateDistrict(crop.district, lang)} · {crop.village}
                  </p>
                  <div className="flex items-start justify-between gap-3 mt-1">
                    <h3 className="text-xl font-bold text-[#2A211B]">
                      {lang === 'kn' && crop.crop_name_kn ? crop.crop_name_kn : crop.crop_name}
                    </h3>
                    <span className="text-lg font-bold text-[#2E7D32] font-mono tabular-nums whitespace-nowrap">
                      ₹{crop.price} / {translateUnit(crop.unit, lang)}
                    </span>
                  </div>
                  <p className="text-sm text-[#4A3B34] mt-2 font-mono tabular-nums">
                    {t('quantityLabel')}: {crop.quantity} {translateUnit(crop.unit, lang)} · {translateStatus(crop.status, lang)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-3 border-t border-[#F0EAE0]">
                  <button
                    type="button"
                    onClick={() => openEditForm(crop)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#E8F5E9] text-[#1B5E20] font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#C8E6C9] min-h-[44px] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    {t('editBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickStatus(crop)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#F3EFE4] text-[#4A3B34] font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#E5DEC9] min-h-[44px] cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {crop.status === 'AVAILABLE' ? t('markSoldOut') : t('markAvailable')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(crop.id)}
                    className="py-2.5 px-4 rounded-xl bg-[#FFF5F5] text-[#B91C1C] font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#FEE2E2] min-h-[44px] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    {t('deleteBtn')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
