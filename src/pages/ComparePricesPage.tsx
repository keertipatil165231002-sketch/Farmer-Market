import React, { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { Award, ExternalLink } from 'lucide-react';
import { LocationBanner } from '../components/LocationBanner.tsx';
import { useApp } from '../context/AppContext.tsx';
import { translateDistrict, translateUnit } from '../i18n/translations.ts';
import type { MarketPriceComparison } from '../types.ts';

interface PriceCropOption {
  crop_name: string;
  category: string;
  unit: string;
}

export const ComparePricesPage: React.FC = () => {
  const { lang, t, location, apiFetch } = useApp();
  const [cropOptions, setCropOptions] = useState<PriceCropOption[]>([]);
  const [selectedCrop, setSelectedCrop] = useState('Tomato');
  const [comparisons, setComparisons] = useState<MarketPriceComparison[]>([]);
  const [loading, setLoading] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    apiFetch<{ crops: PriceCropOption[] }>('/api/prices/crops')
      .then((res) => {
        setCropOptions(res.crops);
        if (res.crops.length > 0 && !res.crops.some((c) => c.crop_name === 'Tomato')) {
          setSelectedCrop(res.crops[0].crop_name);
        }
      })
      .catch(() => {});
  }, [apiFetch]);

  useEffect(() => {
    if (!selectedCrop) return;
    setLoading(true);
    const params = new URLSearchParams({ crop: selectedCrop });
    if (location.lat !== null && location.lng !== null) {
      params.set('lat', String(location.lat));
      params.set('lng', String(location.lng));
    }

    apiFetch<{ comparisons: MarketPriceComparison[] }>(`/api/prices/compare?${params.toString()}`)
      .then((res) => setComparisons(res.comparisons))
      .catch(() => setComparisons([]))
      .finally(() => setLoading(false));
  }, [apiFetch, selectedCrop, location.lat, location.lng]);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }
    if (comparisons.length === 0) return;

    const labels = comparisons.map((c) =>
      lang === 'kn' && c.market_name_kn ? c.market_name_kn : c.market_name
    );
    const dataValues = comparisons.map((c) => c.modal_price);
    const bgColors = comparisons.map((c) => (c.is_cheapest ? '#2E7D32' : '#8D6E63'));

    chartInstanceRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: `${selectedCrop} (${t('modalPriceCol')})`,
            data: dataValues,
            backgroundColor: bgColors,
            borderRadius: 8,
            borderSkipped: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `₹${Number(ctx.raw).toLocaleString('en-IN')}`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (val) => `₹${val}`,
            },
            grid: { color: '#F0EAE0' },
          },
          x: {
            grid: { display: false },
            ticks: { maxRotation: 30, minRotation: 0 },
          },
        },
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [comparisons, lang, selectedCrop, t]);

  const cheapest = comparisons.find((c) => c.is_cheapest) || null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#2A211B]">{t('compareTitle')}</h1>
        <p className="text-base text-[#5A4A42] mt-1">{t('compareSubtitle')}</p>
      </div>

      <LocationBanner />

      {/* Crop Selector + Cheapest Highlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DEC9] p-5 flex flex-col justify-center">
          <label htmlFor="crop-compare-select" className="text-sm font-semibold text-[#5A4A42]">
            {t('selectCropLabel')}
          </label>
          <select
            id="crop-compare-select"
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
            className="mt-2 w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-base font-semibold text-[#2A211B] min-h-[48px]"
          >
            {cropOptions.map((opt) => (
              <option key={opt.crop_name} value={opt.crop_name}>
                {opt.crop_name} ({translateUnit(opt.unit, lang)})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-7 bg-[#E8F5E9] rounded-2xl border border-[#A5D6A7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {cheapest ? (
            <>
              <div>
                <p className="text-xs font-bold text-[#1B5E20] inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  {t('cheapestMarketBanner')}
                </p>
                <h2 className="text-xl font-bold text-[#1B5E20] mt-1">
                  {lang === 'kn' && cheapest.market_name_kn ? cheapest.market_name_kn : cheapest.market_name}
                </h2>
                <p className="text-sm text-[#2E7D32] mt-0.5">
                  {translateDistrict(cheapest.district, lang)}
                  {cheapest.distance_km !== null ? ` · ${cheapest.distance_km} ${t('awayKm')}` : ''}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-3xl font-bold text-[#1B5E20] font-mono tabular-nums">
                  ₹{cheapest.modal_price.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-[#2E7D32]">
                  {t('modalPriceCol')} / {translateUnit(cheapest.unit, lang)}
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#1B5E20]">{t('noPricesForCrop')}</p>
          )}
        </div>
      </div>

      {/* Chart.js Bar Chart */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-6">
        <h2 className="text-lg font-bold text-[#2A211B] mb-4">{t('priceChartTitle')}</h2>
        {loading ? (
          <div className="h-72 bg-[#FAF7F0] rounded-xl animate-pulse" />
        ) : comparisons.length === 0 ? (
          <p className="text-sm text-[#5A4A42] py-12 text-center">{t('noPricesForCrop')}</p>
        ) : (
          <div className="h-72 sm:h-80 w-full">
            <canvas ref={canvasRef} />
          </div>
        )}
      </div>

      {/* Comparison Table */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F3EFE4] border-b border-[#E5DEC9] text-xs font-semibold text-[#5A4A42]">
                <th className="py-3.5 px-4">{t('marketCol')}</th>
                <th className="py-3.5 px-4">{t('districtCol')}</th>
                <th className="py-3.5 px-4 text-right">{t('minPriceCol')}</th>
                <th className="py-3.5 px-4 text-right">{t('modalPriceCol')}</th>
                <th className="py-3.5 px-4 text-right">{t('maxPriceCol')}</th>
                {location.lat !== null && <th className="py-3.5 px-4 text-right">{t('distanceCol')}</th>}
                <th className="py-3.5 px-4">{t('dateCol')}</th>
                <th className="py-3.5 px-4 text-right">{t('actionCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EAE0] text-sm">
              {comparisons.map((row) => (
                <tr key={row.id} className={row.is_cheapest ? 'bg-[#E8F5E9]/70 font-semibold' : 'hover:bg-[#FAF7F0]'}>
                  <td className="py-3.5 px-4 text-[#2A211B]">
                    <div>{lang === 'kn' && row.market_name_kn ? row.market_name_kn : row.market_name}</div>
                    {row.is_cheapest && (
                      <span className="text-xs font-bold text-[#1B5E20] inline-flex items-center gap-1 mt-0.5">
                        <Award className="w-3.5 h-3.5" /> {t('cheapestTag')}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-[#5A4A42]">{translateDistrict(row.district, lang)}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#5A4A42]">
                    ₹{row.min_price.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#2E7D32] font-bold">
                    ₹{row.modal_price.toLocaleString('en-IN')} / {translateUnit(row.unit, lang)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#5A4A42]">
                    ₹{row.max_price.toLocaleString('en-IN')}
                  </td>
                  {location.lat !== null && (
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#2E7D32]">
                      {row.distance_km !== null ? `${row.distance_km} km` : '—'}
                    </td>
                  )}
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#7D6B62]">{row.recorded_date}</td>
                  <td className="py-3.5 px-4 text-right">
                    <a
                      href={row.maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E7D32] hover:underline whitespace-nowrap"
                    >
                      {t('openInMaps')} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
