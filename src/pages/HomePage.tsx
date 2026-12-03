import React, { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, LocateFixed, MapPin, Search, Sprout, Store } from 'lucide-react';
import { CropCard } from '../components/CropCard.tsx';
import { PWAInstallButton } from '../components/PWAInstallButton.tsx';
import { useApp } from '../context/AppContext.tsx';
import { translateDistrict } from '../i18n/translations.ts';
import type { Crop } from '../types.ts';

export const HomePage: React.FC = () => {
  const { lang, t, user, districts, navigate, apiFetch, requestGpsLocation } = useApp();
  const [searchText, setSearchText] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('ALL');
  const [featuredCrops, setFeaturedCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    apiFetch<{ crops: Crop[] }>('/api/crops/featured')
      .then((res) => {
        if (mounted) setFeaturedCrops(res.crops);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [apiFetch]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('crops', { search: searchText.trim(), district: selectedDistrict });
  };

  const handleUseLocationAndBrowse = async () => {
    const ok = await requestGpsLocation();
    if (ok) {
      navigate('crops');
    }
  };

  return (
    <div className="space-y-14">
      {/* Hero Split Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        <div className="bg-white rounded-3xl border border-[#E5DEC9] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs">
          {/* Left Column: Copy + Search */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-semibold text-[#2E7D32] tracking-wide">
              {t('heroBadge')}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#2A211B] mt-3 leading-[1.15] [text-wrap:balance]">
              {t('heroTitle')}
            </h1>
            <p className="text-base sm:text-lg text-[#5A4A42] mt-4 max-w-xl leading-relaxed">
              {t('heroSubtitle')}
            </p>

            {/* Search Form */}
            <form onSubmit={handleHeroSearch} className="mt-7 space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#7D6B62] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={t('searchCropPlaceholder')}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-[#2A211B] text-sm focus:outline-2 focus:outline-[#2E7D32] min-h-[48px]"
                  />
                </div>
                <select
                  aria-label={t('filterDistrictLabel')}
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-[#2A211B] text-sm focus:outline-2 focus:outline-[#2E7D32] min-h-[48px] sm:w-52"
                >
                  <option value="ALL">{t('allDistricts')}</option>
                  {districts.map((d) => (
                    <option key={d.name} value={d.name}>
                      {translateDistrict(d.name, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-[#2E7D32] text-white font-semibold text-base hover:bg-[#256628] transition-colors inline-flex items-center gap-2 min-h-[48px] cursor-pointer"
                >
                  {t('searchButton')}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleUseLocationAndBrowse}
                  className="px-5 py-3 rounded-xl bg-[#E8F5E9] text-[#1B5E20] font-semibold text-sm hover:bg-[#C8E6C9] transition-colors inline-flex items-center gap-2 min-h-[48px] cursor-pointer"
                >
                  <LocateFixed className="w-4 h-4" />
                  {t('useMyLocation')}
                </button>
                <PWAInstallButton variant="hero" />
              </div>
            </form>
          </div>

          {/* Right Column: Editorial Karnataka Harvest Image */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-[#EFECE3]">
            <img
              src="/src/assets/images/hero_karnataka_harvest_1796297697243.jpg"
              alt="Karnataka farmer market produce harvest"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* 4-Column Quantitative Strip below Hero */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5">
            <p className="text-2xl sm:text-3xl font-bold text-[#2E7D32] font-mono tabular-nums">28+</p>
            <p className="text-sm text-[#5A4A42] mt-1">{t('statsCrops')}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5">
            <p className="text-2xl sm:text-3xl font-bold text-[#2E7D32] font-mono tabular-nums">12</p>
            <p className="text-sm text-[#5A4A42] mt-1">{t('statsMarkets')}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5">
            <p className="text-2xl sm:text-3xl font-bold text-[#6D4C41] font-mono tabular-nums">18+</p>
            <p className="text-sm text-[#5A4A42] mt-1">{t('statsDistricts')}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5">
            <p className="text-2xl sm:text-3xl font-bold text-[#6D4C41] font-mono tabular-nums">72+</p>
            <p className="text-sm text-[#5A4A42] mt-1">{t('statTotalPrices')}</p>
          </div>
        </div>
      </section>

      {/* Quick Links Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#2A211B]">{t('quickLinksTitle')}</h2>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <button
            type="button"
            onClick={() => navigate('crops')}
            className="text-left bg-white rounded-2xl border border-[#E5DEC9] p-6 hover:border-[#2E7D32] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center">
                <Sprout className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#2A211B] mt-4">{t('quickBrowseCrops')}</h3>
              <p className="text-sm text-[#5A4A42] mt-1.5 leading-relaxed">{t('quickBrowseCropsDesc')}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E7D32] mt-5">
              {t('navCrops')} <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('compare')}
            className="text-left bg-white rounded-2xl border border-[#E5DEC9] p-6 hover:border-[#2E7D32] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#2A211B] mt-4">{t('quickComparePrices')}</h3>
              <p className="text-sm text-[#5A4A42] mt-1.5 leading-relaxed">{t('quickComparePricesDesc')}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E7D32] mt-5">
              {t('navCompare')} <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('markets')}
            className="text-left bg-white rounded-2xl border border-[#E5DEC9] p-6 hover:border-[#2E7D32] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#F3EFE4] text-[#6D4C41] flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#2A211B] mt-4">{t('quickMarketDir')}</h3>
              <p className="text-sm text-[#5A4A42] mt-1.5 leading-relaxed">{t('quickMarketDirDesc')}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6D4C41] mt-5">
              {t('navMarkets')} <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate(user?.role === 'FARMER' ? 'farmer-dashboard' : 'login')}
            className="text-left bg-white rounded-2xl border border-[#E5DEC9] p-6 hover:border-[#2E7D32] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#F3EFE4] text-[#6D4C41] flex items-center justify-center">
                <Store className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#2A211B] mt-4">{t('quickFarmerPortal')}</h3>
              <p className="text-sm text-[#5A4A42] mt-1.5 leading-relaxed">{t('quickFarmerPortalDesc')}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6D4C41] mt-5">
              {user?.role === 'FARMER' ? t('navFarmerDash') : t('signIn')} <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      </section>

      {/* Featured Crops Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2A211B]">{t('featuredCropsTitle')}</h2>
            <p className="text-sm sm:text-base text-[#5A4A42] mt-1">{t('featuredCropsSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('crops')}
            className="px-5 py-2.5 rounded-xl border border-[#2E7D32] text-[#2E7D32] font-semibold text-sm hover:bg-[#2E7D32] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('viewAllCrops')}
          </button>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-[#E5DEC9] h-96 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCrops.map((crop) => (
              <CropCard key={crop.id} crop={crop} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
