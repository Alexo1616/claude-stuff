import { lazy, Suspense, useMemo, useState } from 'react';
import { useAppData } from './state/useAppData';
import { UiContext, type Route } from './state/UiContext';
import { useApplySettings } from './hooks/useTheme';
import { ROUTE_HASH, useHashRoute } from './hooks/useHashRoute';
import { PracticeView } from './views/PracticeView';
import { TextsView } from './views/TextsView';
import { SettingsView } from './views/SettingsView';
import { t } from './i18n';
import styles from './App.module.css';

// Statistik (mit Recharts) erst bei Bedarf laden
const DashboardView = lazy(() =>
  import('./views/DashboardView').then((m) => ({ default: m.DashboardView })),
);

const NAV: { route: Route; label: string }[] = [
  { route: 'practice', label: t.nav.practice },
  { route: 'texts', label: t.nav.texts },
  { route: 'stats', label: t.nav.stats },
  { route: 'settings', label: t.nav.settings },
];

export function App() {
  const { data, saveError } = useAppData();
  const theme = useApplySettings(data.settings);
  const [route, navigate] = useHashRoute();
  const [focusMode, setFocusMode] = useState(false);
  const ui = useMemo(() => ({ setFocusMode, navigate }), [navigate]);

  return (
    <UiContext.Provider value={ui}>
      <a href="#main" className={styles.skip}>
        {t.app.skipToContent}
      </a>
      <div className={`${styles.shell} ${focusMode ? styles.focus : ''}`}>
        {!focusMode && (
          <header className={styles.header}>
            <a href={ROUTE_HASH.practice} className={styles.brand}>
              <span className={styles.logo} aria-hidden="true">
                ⌨
              </span>
              {t.app.name}
            </a>
            <nav aria-label={t.app.mainNav}>
              <ul className={styles.nav}>
                {NAV.map((n) => (
                  <li key={n.route}>
                    <a
                      href={ROUTE_HASH[n.route]}
                      aria-current={route === n.route ? 'page' : undefined}
                      className={styles.navLink}
                    >
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </header>
        )}

        <p className={styles.mobileNotice} role="note">
          {t.app.mobileNotice}
        </p>
        {saveError && (
          <p className="notice" role="alert">
            {t.app.storageError}
          </p>
        )}

        <main id="main" className={styles.main} tabIndex={-1}>
          {route === 'practice' && <PracticeView />}
          {route === 'texts' && <TextsView />}
          {route === 'stats' && (
            <Suspense fallback={<p role="status">{t.app.loading}</p>}>
              <DashboardView theme={theme} />
            </Suspense>
          )}
          {route === 'settings' && <SettingsView />}
        </main>
      </div>
    </UiContext.Provider>
  );
}
