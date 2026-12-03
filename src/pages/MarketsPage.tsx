import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Clock, ExternalLink, MapPin, Phone, Search } from 'lucide-react';
import { LocationBanner } from '../components/LocationBanner.tsx';
import { useApp } from '../context/AppContext.tsx';
import { translateDistrict } from '../i18n/translations.ts';
import type { Market } from '../types.ts';

export const MarketsPage: React.FC = () => {
  const { lang, t, districts, location, apiFetch } = useApp();
  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState('ALL');
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMarkets = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (district !== 'ALL') params.set('district', district);
      if (location.lat !== null && location.lng !== null) {
        params.set('lat', String(location.lat));
        params.set('lng', String(location.lng));
        params.set('sort', 'distance');
      }
      const res = await apiFetch<{ markets: Market[] }>(`/api/markets?${params.toString()}`);
      setMarkets(res.markets);
    } catch {
      setMarkets([]);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, search, district, location.lat, location.lng]);

  useEffect(() => {
    loadMarkets();
  }, [loadMarkets]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-[#E5DEC9] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <h1 className="text-3xl font-bold text-[#2A211B]">{t('marketsTitle')}</h1>
          <p className="text-base text-[#5A4A42] mt-2">{t('marketsSubtitle')}</p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#7D6B62] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('searchMarketsPlaceholder')}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[44px]"
              />
            </div>
            <select
              aria-label={t('filterDistrictLabel')}
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[44px]"
            >
              <option value="ALL">{t('allDistricts')}</option>
              {districts.map((d) => (
                <option key={d.name} value={d.name}>
                  {translateDistrict(d.name, lang)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="lg:col-span-5 min-h-[200px] bg-[#EFECE3]">
          <img
            src="/src/assets/images/market_apmc_karnataka_1796297698862.jpg"
            alt="Karnataka APMC market yard"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <LocationBanner />

      {/* Markets Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-[#E5DEC9] h-64 animate-pulse" />
          ))}
        </div>
      ) : markets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-12 text-center">
          <p className="text-lg font-semibold text-[#2A211B]">{t('noMarketsFound')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {markets.map((m) => (
            <article
              key={m.id}
              className="bg-white rounded-2xl border border-[#E5DEC9] p-6 flex flex-col justify-between space-y-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-[#6D4C41]">
                    {translateDistrict(m.district, lang)}
                  </p>
                  {m.distance_km !== null && m.distance_km !== undefined && (
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#2E7D32]">
                      {m.distance_km} {t('awayKm')}
                    </span>
                  )}
                </div>

                <h2 className="text-xl font-bold text-[#2A211B] mt-1">
                  {lang === 'kn' && m.name_kn ? m.name_kn : m.name}
                </h2>
                {m.name_kn && (
                  <p className="text-xs text-[#7D6B62] mt-0.5">{lang === 'kn' ? m.name : m.name_kn}</p>
                )}

                <p className="text-sm text-[#4A3B34] mt-3 inline-flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                  <span>{m.address}</span>
                </p>

                <div className="mt-4 pt-4 border-t border-[#F0EAE0] space-y-2 text-sm text-[#4A3B34]">
                  <p className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#6D4C41] shrink-0" />
                    <span>
                      <strong>{t('marketDaysLabel')}:</strong> {m.market_days}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#6D4C41] shrink-0" />
                    <span>
                      <strong>{t('marketHoursLabel')}:</strong> {m.hours}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#2E7D32] shrink-0" />
                    <a href={`tel:${m.phone}`} className="font-mono tabular-nums text-[#2E7D32] font-semibold hover:underline">
                      {m.phone}
                    </a>
                  </p>
                </div>
              </div>

              <a
                href={m.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-[#2E7D32] text-white font-semibold text-sm text-center inline-flex items-center justify-center gap-2 hover:bg-[#256628] transition-colors min-h-[44px]"
              >
                {t('directionsBtn')}
                <ExternalLink className="w-4 h-4" />
              </a>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
