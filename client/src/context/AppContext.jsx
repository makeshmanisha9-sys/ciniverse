import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { systemAPI } from '../services/api';

const AppContext = createContext(null);

export const DEMO_CITIES = ['Chennai', 'Bengaluru', 'Hyderabad', 'Mumbai', 'Kochi'];

export function AppProvider({ children }) {
  const [city, setCity] = useState(() => localStorage.getItem('cineverse_city') || 'Chennai');
  const [toasts, setToasts] = useState([]);
  const [atmosphereBackdrop, setAtmosphereBackdrop] = useState(null);
  const [serverCapabilities, setServerCapabilities] = useState({
    demoMode: true,
    razorpayConfigured: false,
    googleMapsConfigured: false,
    googleAuthConfigured: false,
  });

  useEffect(() => {
    localStorage.setItem('cineverse_city', city);
  }, [city]);

  useEffect(() => {
    systemAPI
      .health()
      .then((res) => setServerCapabilities(res))
      .catch(() => {});
  }, []);

  const addToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <AppContext.Provider
      value={{
        city,
        setCity,
        toasts,
        addToast,
        dismissToast,
        serverCapabilities,
        atmosphereBackdrop,
        setAtmosphereBackdrop,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
