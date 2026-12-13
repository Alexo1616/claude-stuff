import { useCallback, useEffect, useState } from 'react';
import type { Route } from '../state/UiContext';

const ROUTES: Record<string, Route> = {
  '#/ueben': 'practice',
  '#/texte': 'texts',
  '#/statistik': 'stats',
  '#/einstellungen': 'settings',
};

export const ROUTE_HASH: Record<Route, string> = {
  practice: '#/ueben',
  texts: '#/texte',
  stats: '#/statistik',
  settings: '#/einstellungen',
};

function parse(hash: string): Route {
  return ROUTES[hash] ?? 'practice';
}

/** Minimaler Hash-Router, damit die Ansicht einen Reload übersteht. */
export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));

  useEffect(() => {
    const onHash = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((r: Route) => {
    if (window.location.hash !== ROUTE_HASH[r]) window.location.hash = ROUTE_HASH[r];
    setRoute(r);
  }, []);

  return [route, navigate];
}
