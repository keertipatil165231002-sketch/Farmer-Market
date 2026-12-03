import React, { useEffect, useState } from 'react';
import { ArrowLeft, Heart, Mail, MapPin, Phone, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { translateCategory, translateDistrict, translateStatus, translateUnit } from '../i18n/translations.ts';
import type { Crop } from '../types.ts';

export const CropDetailPage: React.FC = () => {
  const { lang, t, selectedCropId, user, apiFetch, navigate, notify } = useApp();
  const [crop, setCrop] = useState<Crop | null>(null);
  const [loading, setLoading] = useState(true);
  const [fav, setFav] = useState(false);

  useEffect(() => {
    if (!selectedCropId) return;
    setLoading(true);
    apiFetch<{ crop: Crop }>(`/api/crops/${selectedCropId}`)
      .then((res) => {
        setCrop(res.crop);
        setFav(Boolean(res.crop.is_favourite));
      })
      .catch(() => setCrop(null))
      .finally(() => setLoading(false));
  }, [apiFetch, selectedCropId]);

  const handleToggleFav = async () => {
    if (!crop) return;
    if (!user) {
      notify(t('signInToSave'), 'error');
      navigate('login');
      return;
    }
    try {
      const res = await apiFetch<{ is_favourite: boolean }>(`/api/favourites/${crop.id}`, {
        method: 'POST',
      });
      setFav(res.is_favourite);
      notify(res.is_favourite ? t('savedFavourite') : t('addToFavourites'));
    } catch (err) {
      notify(err instanceof Error ? err.message : t('errorGeneric'), 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8">
        <div className="bg-white rounded-2xl border border-[#E5DEC9] h-96 animate-pulse" />
      </div>
    );
  }

  if (!crop) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 text-center">
        <p className="text-lg font-semibold text-[#2A211B]">{t('noCropsFound')}</p>
        <button
          type="button"
          onClick={() => navigate('crops')}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#2E7D32] text-white font-semibold cursor-pointer"
        >
          {t('backToCrops')}
        </button>
      </div>
    );
  }

  const title = lang === 'kn' && crop.crop_name_kn ? crop.crop_name_kn : crop.crop_name;
  const subtitle = lang === 'kn' ? crop.crop_name : crop.crop_name_kn;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate('crops')}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#2E7D32] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {t('backToCrops')}
      </button>

      <div className="bg-white rounded-3xl border border-[#E5DEC9] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 bg-[#EFECE3] min-h-[280px]">
          <img
            src={crop.image_url || '/src/assets/images/crop_vegetables_1796297697387.jpg'}
            alt={title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#6D4C41] flex flex-wrap items-center gap-2">
              <span>{translateCategory(crop.category, lang)}</span>
              <span aria-hidden="true">·</span>
              <span>{translateStatus(crop.status, lang)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{t('harvestedOn')}: {crop.harvest_date}</span>
            </p>

            <h1 className="text-3xl font-bold text-[#2A211B] mt-2">{title}</h1>
            {subtitle && <p className="text-sm text-[#7D6B62] mt-1">{subtitle}</p>}

            <div className="mt-6 grid grid-cols-2 gap-4 py-4 border-y border-[#F0EAE0]">
              <div>
                <p className="text-xs text-[#6D4C41]">{t('askingPrice')}</p>
                <p className="text-2xl font-bold text-[#2E7D32] font-mono tabular-nums mt-0.5">
                  ₹{crop.price.toLocaleString('en-IN')}{' '}
                  <span className="text-sm font-normal text-[#5A4A42]">/ {translateUnit(crop.unit, lang)}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6D4C41]">{t('availableQuantity')}</p>
                <p className="text-2xl font-bold text-[#2A211B] font-mono tabular-nums mt-0.5">
                  {crop.quantity} {translateUnit(crop.unit, lang)}
                </p>
              </div>
            </div>

            {crop.description && (
              <div className="mt-5">
                <p className="text-xs font-semibold text-[#6D4C41]">{t('cropDescription')}</p>
                <p className="text-sm text-[#4A3B34] mt-1 leading-relaxed">{crop.description}</p>
              </div>
            )}

            <div className="mt-5">
              <p className="text-xs font-semibold text-[#6D4C41]">{t('farmerLocation')}</p>
              <p className="text-sm font-medium text-[#2A211B] mt-1 inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#2E7D32]" />
                {crop.village}, {translateDistrict(crop.district, lang)}, Karnataka
              </p>
            </div>
          </div>

          {/* Direct Farmer Contact */}
          <div className="pt-5 border-t border-[#F0EAE0] space-y-4">
            <h2 className="text-sm font-bold text-[#2A211B]">{t('farmerContactTitle')}</h2>
            <div className="flex flex-wrap items-center gap-4 text-sm text-[#4A3B34]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <UserIcon className="w-4 h-4 text-[#2E7D32]" />
                {crop.farmer_name}
              </span>
              {crop.farmer_phone && (
                <a
                  href={`tel:${crop.farmer_phone}`}
                  className="inline-flex items-center gap-1.5 text-[#2E7D32] font-mono tabular-nums font-semibold hover:underline"
                >
                  <Phone className="w-4 h-4" />
                  {crop.farmer_phone}
                </a>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              {crop.farmer_phone && (
                <a
                  href={`tel:${crop.farmer_phone}`}
                  className="flex-1 min-w-[160px] py-3 px-4 rounded-xl bg-[#2E7D32] text-white font-semibold text-sm text-center inline-flex items-center justify-center gap-2 hover:bg-[#256628] min-h-[44px]"
                >
                  <Phone className="w-4 h-4" />
                  {t('callFarmer')}
                </a>
              )}
              {crop.farmer_email && (
                <a
                  href={`mailto:${crop.farmer_email}?subject=${encodeURIComponent(crop.crop_name)}`}
                  className="py-3 px-4 rounded-xl border border-[#D7CEB8] text-[#2A211B] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FAF7F0] min-h-[44px]"
                >
                  <Mail className="w-4 h-4" />
                  {t('emailFarmer')}
                </a>
              )}
              <button
                type="button"
                onClick={handleToggleFav}
                className={`py-3 px-4 rounded-xl border font-semibold text-sm inline-flex items-center justify-center gap-2 min-h-[44px] cursor-pointer ${
                  fav
                    ? 'bg-[#E8F5E9] border-[#2E7D32] text-[#1B5E20]'
                    : 'border-[#D7CEB8] text-[#6D4C41] hover:bg-[#FAF7F0]'
                }`}
              >
                <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                {fav ? t('savedFavourite') : t('addToFavourites')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
