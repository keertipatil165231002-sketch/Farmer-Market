import React, { useState } from 'react';
import { useApp } from '../context/AppContext.tsx';
import type { User } from '../types.ts';

export const LoginPage: React.FC = () => {
  const { t, apiFetch, loginWithPayload, navigate, notify } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (loginEmail: string, loginPass: string) => {
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: User; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      loginWithPayload(res.user, res.token);
      notify(`${t('signIn')}: ${res.user.name}`);
      if (res.user.role === 'FARMER') navigate('farmer-dashboard');
      else if (res.user.role === 'ADMIN') navigate('admin-dashboard');
      else navigate('crops');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(email, password);
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 pt-10">
      <div className="bg-white rounded-3xl border border-[#E5DEC9] p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2A211B]">{t('loginTitle')}</h1>
        <p className="text-sm text-[#5A4A42] mt-1.5">{t('loginSubtitle')}</p>

        {error && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#FFF5F5] border border-[#DC2626]/30 text-sm text-[#991B1B] font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold text-[#2A211B] mb-1.5">
              {t('emailLabel')}
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@farmermarket.com"
              className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[48px]"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-[#2A211B] mb-1.5">
              {t('passwordLabel')}
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-4 py-3 rounded-xl bg-[#FAF7F0] border border-[#D7CEB8] text-sm min-h-[48px]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#2E7D32] text-white font-semibold text-base hover:bg-[#256628] transition-colors disabled:opacity-60 min-h-[48px] cursor-pointer"
          >
            {submitting ? t('loadingText') : t('signInBtn')}
          </button>
        </form>

        <p className="mt-5 text-sm text-center text-[#5A4A42]">
          {t('noAccountPrompt')}{' '}
          <button
            type="button"
            onClick={() => navigate('register')}
            className="font-semibold text-[#2E7D32] hover:underline cursor-pointer"
          >
            {t('createAccountLink')}
          </button>
        </p>

        {/* Demo Login Quick Buttons */}
        <div className="mt-7 pt-6 border-t border-[#F0EAE0] space-y-2.5">
          <p className="text-xs font-bold text-[#6D4C41] uppercase tracking-wider">{t('demoAccountsTitle')}</p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => performLogin('ramesh.gowda@farmermarket.com', 'Farmer@123')}
              className="w-full py-2.5 px-4 rounded-xl bg-[#E8F5E9] text-[#1B5E20] text-sm font-semibold hover:bg-[#C8E6C9] text-left flex items-center justify-between cursor-pointer"
            >
              <span>{t('demoFarmer')}</span>
              <span className="font-mono text-xs">Farmer@123</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => performLogin('ananya.rao@farmermarket.com', 'Customer@123')}
              className="w-full py-2.5 px-4 rounded-xl bg-[#F3EFE4] text-[#4A3B34] text-sm font-semibold hover:bg-[#E5DEC9] text-left flex items-center justify-between cursor-pointer"
            >
              <span>{t('demoCustomer')}</span>
              <span className="font-mono text-xs">Customer@123</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => performLogin('admin@farmermarket.com', 'Admin@123')}
              className="w-full py-2.5 px-4 rounded-xl bg-[#EFECE3] text-[#2A211B] text-sm font-semibold hover:bg-[#E0D8C3] text-left flex items-center justify-between cursor-pointer"
            >
              <span>{t('demoAdmin')}</span>
              <span className="font-mono text-xs">Admin@123</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
