import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { publicApi } from '../services/api.js';

const PortfolioContext = createContext(null);

export function PortfolioProvider({ children }) {
  const [data, setData] = useState({
    profile: null,
    skills: [],
    projects: [],
    experiences: [],
    education: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshPortfolio = useCallback(async () => {
    try {
      setError(null);
      const next = await publicApi.getPortfolio();
      setData({
        profile: next.profile || null,
        skills: next.skills || [],
        projects: next.projects || [],
        experiences: next.experiences || [],
        education: next.education || [],
      });
    } catch (err) {
      setError(err.message || 'Unable to load portfolio data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPortfolio();
  }, [refreshPortfolio]);

  // Keep browser document title & favicon synced with Admin profile settings
  useEffect(() => {
    const profile = data.profile;
    if (!profile) return;
    if (profile.name) {
      document.title = profile.role
        ? `${profile.name} — ${profile.role} Portfolio`
        : `${profile.name} — Portfolio`;
    }
    if (profile.logoUrl) {
      let link = document.querySelector('link[rel="icon"]');
      if (link) {
        link.href = profile.logoUrl;
      }
    }
  }, [data.profile]);

  const value = useMemo(
    () => ({ ...data, loading, error, refreshPortfolio }),
    [data, loading, error, refreshPortfolio],
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
