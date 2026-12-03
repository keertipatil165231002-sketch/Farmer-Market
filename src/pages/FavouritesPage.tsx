import React, { useEffect, useState } from 'react';
import { CropCard } from '../components/CropCard.tsx';
import { useApp } from '../context/AppContext.tsx';
import type { Crop } from '../types.ts';

export const FavouritesPage: React.FC = () => {
  const { t, user, apiFetch, navigate } = useApp();
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    apiFetch<{ items: Crop[] }>('/api/favourites')
      .then((res) => setCrops(res.items))
      .catch(() => setCrops([]))
      .finally(() => setLoading(false));
  }, [apiFetch, user]);

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 text-center">
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-10">
          <h1 className="text-2xl font-bold text-[#2A211B]">{t('favouritesTitle')}</h1>
          <p className="text-sm text-[#5A4A42] mt-2">{t('signInToSave')}</p>
          <button
            type="button"
            onClick={() => navigate('login')}
            className="mt-5 px-6 py-3 rounded-xl bg-[#2E7D32] text-white font-semibold cursor-pointer"
          >
            {t('signIn')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#2A211B]">{t('favouritesTitle')}</h1>
        <p className="text-base text-[#5A4A42] mt-1">{t('favouritesSubtitle')}</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-[#E5DEC9] h-80 animate-pulse" />
          ))}
        </div>
      ) : crops.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-12 text-center">
          <p className="text-lg font-semibold text-[#2A211B]">{t('noFavourites')}</p>
          <button
            type="button"
            onClick={() => navigate('crops')}
            className="mt-4 px-6 py-3 rounded-xl bg-[#2E7D32] text-white font-semibold cursor-pointer"
          >
            {t('browseCropsCta')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {crops.map((crop) => (
            <CropCard
              key={crop.id}
              crop={crop}
              onFavouriteChange={(id, isFav) => {
                if (!isFav) {
                  setCrops((prev) => prev.filter((item) => item.id !== id));
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
