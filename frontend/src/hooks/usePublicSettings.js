import { useEffect, useState } from 'react';
import { productsApi } from '../services/products.api.js';

let cachedSettings = null;
let pendingPromise = null;

function fetchPublicSettingsOnce() {
  if (cachedSettings) return Promise.resolve(cachedSettings);
  if (!pendingPromise) {
    pendingPromise = productsApi
      .getPublicSettings()
      .then((data) => {
        cachedSettings = data;
        return data;
      })
      .finally(() => {
        pendingPromise = null;
      });
  }
  return pendingPromise;
}

export function usePublicSettings() {
  const [settings, setSettings] = useState(cachedSettings);

  useEffect(() => {
    if (cachedSettings) return;
    let active = true;
    fetchPublicSettingsOnce()
      .then((data) => {
        if (active) setSettings(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return settings;
}
