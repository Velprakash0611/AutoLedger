import { createContext, useContext, useEffect, useState } from 'react';
import { fetchPublicConfig } from '../api/client';

const AppContext = createContext(null);

const FALLBACK_CONFIG = {
  app: { name: 'AutoLedger', subtitle: 'Vehicle Expense Tracker', version: '1.0.0' },
  locale: {
    currency_symbol: '₹',
    currency_code: 'INR',
    distance_unit: 'km',
    volume_unit: 'L',
    mileage_unit: 'km/L',
    density_unit: 'kg/m3',
  },
  options: {
    vehicle_types: ['Car', 'Bike', 'Scooter', 'SUV', 'Truck', 'Other'],
    fuel_types: ['Petrol', 'Diesel', 'CNG', 'EV', 'Hybrid'],
    fuel_categories: ['Normal', 'Power', 'XP95', 'Speed', 'Other'],
    service_categories: ['General Service', 'Tyre Service', 'Spare Parts Replacement', 'Other'],
    challan_statuses: ['Pending', 'Paid', 'Disputed'],
  },
  ui: { default_theme: 'dark' },
};

export function AppProvider({ children }) {
  const [config, setConfig] = useState(FALLBACK_CONFIG);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('autoledger-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(theme);
    localStorage.setItem('autoledger-theme', theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    fetchPublicConfig()
      .then((data) => {
        if (active && data) {
          setConfig({
            ...FALLBACK_CONFIG,
            ...data,
            app: { ...FALLBACK_CONFIG.app, ...(data.app || {}) },
            locale: { ...FALLBACK_CONFIG.locale, ...(data.locale || {}) },
            options: { ...FALLBACK_CONFIG.options, ...(data.options || {}) },
            ui: { ...FALLBACK_CONFIG.ui, ...(data.ui || {}) },
          });
        }
      })
      .catch(() => {
        // Keep fallback config when backend is offline during initial render.
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const formatMoney = (value) => {
    const sym = config.locale.currency_symbol || '₹';
    const num = Number(value || 0);
    return `${sym}${num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatCompactMoney = (value) => {
    const sym = config.locale.currency_symbol || '₹';
    const num = Number(value || 0);
    return `${sym}${num.toLocaleString('en-IN', {
      maximumFractionDigits: 0,
    })}`;
  };

  return (
    <AppContext.Provider value={{ config, theme, toggleTheme, formatMoney, formatCompactMoney }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
