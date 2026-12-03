import React, { useState } from 'react';
import { useApp } from '../context/AppContext.tsx';
import { translateDistrict } from '../i18n/translations.ts';
import type { User, UserRole } from '../types.ts';

export const RegisterPage: React.FC = () => {
  const { lang, t, districts, apiFetch, loginWithPayload, navigate, notify } = useApp();

  const [role, setRole] = useState<UserRole>('FARMER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('Mandya');
  const [village, setVillage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: User; token: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role, phone, district, village }),
      });
      loginWithPayload(res.user, res.token);
      notify(`${t('registerBtn')}: ${res.user.name}`);
      if (res.user.role === 'FARMER') navigate('farmer-dashboard');
      else navigate('crops');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 pt-10">
      <div className="bg-white rounded-3xl border border-[#E5DEC9] p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2A211B]">{t('registerTitle')}</h1>
        <p className="text-sm text-[#5A4A42] mt-1.5">{t('registerSubtitle')}</p>

        {error && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#FFF5F5] border border-[#DC2626]/30 text-sm text-[#991B1B] font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Role Segmented Control */}
          <div>
            <span className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('roleLabel')}</span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#EFECE3] rounded-xl border border-[#E0D8C3]">
              <button
                type="button"
                onClick={() => setRole('FARMER')}
                className={`py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer min-h-[44px] ${
                  role === 'FARMER' ? 'bg-[#2E7D32] text-white' : 'text-[#5A4A42]'
                }`}
              >
                {t('roleFarmer')}
              </button>
              <button
                type="button"
                onClick={() => setRole('CUSTOMER')}
                className={`py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer min-h-[44px] ${
                  role === 'CUSTOMER' ? 'bg-[#2E7D32] text-white' : 'text-[#5A4A42]'
                }`}
              >
                {t('roleCustomer')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('fullNameLabel')}</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('phoneLabel')}</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 00000"
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('emailLabel')}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[44px]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('passwordLabel')}</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('districtLabel')}</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[44px]"
              >
                {districts.map((d) => (
                  <option key={d.name} value={d.name}>
                    {translateDistrict(d.name, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#2A211B] mb-1.5">{t('villageLabel')}</label>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[44px]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#2E7D32] text-white font-semibold text-base hover:bg-[#256628] transition-colors disabled:opacity-60 min-h-[48px] cursor-pointer"
          >
            {submitting ? t('loadingText') : t('registerBtn')}
          </button>
        </form>

        <p className="mt-5 text-sm text-center text-[#5A4A42]">
          {t('haveAccountPrompt')}{' '}
          <button
            type="button"
            onClick={() => navigate('login')}
            className="font-semibold text-[#2E7D32] hover:underline cursor-pointer"
          >
            {t('signInLink')}
          </button>
        </p>
      </div>
    </div>
  );
};
