import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { AppView, DistrictCoord, Language, User } from '../types.ts';

interface LocationState {
  lat: number | null;
  lng: number | null;
  label: string;
}

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
  user: User | null;
  authLoading: boolean;
  loginWithPayload: (user: User, token: string) => void;
  logout: () => Promise<void>;
  apiFetch: <T>(url: string, options?: RequestInit) => Promise<T>;
  view: AppView;
  selectedCropId: number | null;
  searchPreset: { search: string; district: string };
  navigate: (nextView: AppView, opts?: { cropId?: number; search?: string; district?: string }) => void;
  location: LocationState;
  setManualLocation: (lat: number, lng: number, label: string) => void;
  clearLocation: () => void;
  requestGpsLocation: () => Promise<boolean>;
  districts: DistrictCoord[];
  notify: (text: string, type?: 'success' | 'error') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>('en');
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [view, setView] = useState<AppView>('home');
  const [selectedCropId, setSelectedCropId] = useState<number | null>(null);
  const [searchPreset, setSearchPreset] = useState<{ search: string; district: string }>({
    search: '',
    district: 'ALL',
  });

  const [location, setLocation] = useState<LocationState>({ lat: null, lng: null, label: '' });
  const [districts, setDistricts] = useState<DistrictCoord[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((m) => m.id !== id));
    }, 3500);
  }, []);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    document.documentElement.lang = nextLang;
  }, []);

  const t = useCallback(
    (key: string) => {
      return TRANSLATIONS[lang][key] || TRANSLATIONS.en[key] || key;
    },
    [lang]
  );

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      headers.set('X-Requested-With', 'XMLHttpRequest');
      if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      const res = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [meRes, distRes] = await Promise.all([
          fetch('/api/auth/me', { credentials: 'include' }).then((r) => r.json()),
          fetch('/api/meta/districts').then((r) => r.json()),
        ]);
        if (!mounted) return;
        if (meRes?.user) setUser(meRes.user);
        if (distRes?.districts) setDistricts(distRes.districts);
      } catch {
        // Ignore startup network hiccup
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const loginWithPayload = useCallback((nextUser: User, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout failure
    }
    setUser(null);
    setToken(null);
    setView('home');
  }, [apiFetch]);

  const navigate = useCallback(
    (nextView: AppView, opts?: { cropId?: number; search?: string; district?: string }) => {
      if (opts?.cropId !== undefined) setSelectedCropId(opts.cropId);
      if (opts?.search !== undefined || opts?.district !== undefined) {
        setSearchPreset({
          search: opts.search ?? '',
          district: opts.district ?? 'ALL',
        });
      }
      setView(nextView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const setManualLocation = useCallback((lat: number, lng: number, label: string) => {
    setLocation({ lat, lng, label });
  }, []);

  const clearLocation = useCallback(() => {
    setLocation({ lat: null, lng: null, label: '' });
  }, []);

  const requestGpsLocation = useCallback((): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        notify('Geolocation is not supported in this browser. Pick a district below.', 'error');
        resolve(false);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`,
          });
          notify(lang === 'kn' ? 'ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಗುರುತಿಸಲಾಗಿದೆ' : 'GPS location detected', 'success');
          resolve(true);
        },
        () => {
          notify(
            lang === 'kn'
              ? 'ಜಿಪಿಎಸ್ ಅನುಮತಿ ಲಭ್ಯವಿಲ್ಲ — ದಯವಿಟ್ಟು ನಗರ/ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ'
              : 'GPS access denied — select a Karnataka city/district instead.',
            'error'
          );
          resolve(false);
        },
        { enableHighAccuracy: false, timeout: 6000 }
      );
    });
  }, [lang, notify]);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t,
        user,
        authLoading,
        loginWithPayload,
        logout,
        apiFetch,
        view,
        selectedCropId,
        searchPreset,
        navigate,
        location,
        setManualLocation,
        clearLocation,
        requestGpsLocation,
        districts,
        notify,
      }}
    >
      {children}
      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="status"
              className={`px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
                toast.type === 'error'
                  ? 'bg-[#FFF5F5] border-[#DC2626]/30 text-[#991B1B]'
                  : 'bg-[#E8F5E9] border-[#2E7D32]/30 text-[#1B5E20]'
              }`}
            >
              {toast.text}
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
