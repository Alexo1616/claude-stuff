import type { ErrorMode } from '../core/typingEngine';
import type { FontFamilySetting, ThemeSetting } from '../core/types';
import { layouts } from '../core/layouts';
import { useAppData } from '../state/useAppData';
import { DataSection } from '../components/DataSection';
import { t } from '../i18n';
import styles from './SettingsView.module.css';

export function SettingsView() {
  const { data, updateSettings } = useAppData();
  const s = data.settings;

  return (
    <section className={styles.view} aria-labelledby="settings-title">
      <h1 id="settings-title">{t.settings.title}</h1>

      <div className="card">
        <h2>{t.settings.appearance}</h2>
        <div className={styles.grid}>
          <fieldset className={styles.fieldset}>
            <legend className="field-label">{t.settings.theme}</legend>
            <div className="segmented">
              {(['system', 'light', 'dark'] as ThemeSetting[]).map((v) => (
                <label key={v}>
                  <input
                    type="radio"
                    name="theme"
                    checked={s.theme === v}
                    onChange={() => updateSettings({ theme: v })}
                  />
                  <span>{t.settings.themes[v]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend className="field-label">{t.settings.fontFamily}</legend>
            <div className="segmented">
              {(['mono', 'sans'] as FontFamilySetting[]).map((v) => (
                <label key={v}>
                  <input
                    type="radio"
                    name="font"
                    checked={s.fontFamily === v}
                    onChange={() => updateSettings({ fontFamily: v })}
                  />
                  <span>{t.settings.fonts[v]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <label htmlFor="font-size">
              {t.settings.fontSize}: {s.fontSize} px
            </label>
            <input
              id="font-size"
              type="range"
              min={18}
              max={44}
              step={2}
              value={s.fontSize}
              onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
              className={styles.range}
            />
          </div>
        </div>
        <p className={styles.preview}>{t.settings.preview}</p>
      </div>

      <div className="card">
        <h2>{t.settings.practice}</h2>
        <div className={styles.stack}>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={s.showKeyboard}
              onChange={(e) => updateSettings({ showKeyboard: e.target.checked })}
            />
            {t.settings.showKeyboard}
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={s.showHands}
              onChange={(e) => updateSettings({ showHands: e.target.checked })}
            />
            {t.settings.showHands}
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={s.sound}
              onChange={(e) => updateSettings({ sound: e.target.checked })}
            />
            {t.settings.sound}
          </label>

          <fieldset className={styles.fieldset}>
            <legend className="field-label">{t.settings.errorMode}</legend>
            {(['correct', 'continue'] as ErrorMode[]).map((v) => (
              <label key={v} className={styles.radioRow}>
                <input
                  type="radio"
                  name="errorMode"
                  checked={s.errorMode === v}
                  onChange={() => updateSettings({ errorMode: v })}
                  aria-describedby={`errmode-${v}`}
                />
                <span>
                  <strong>{t.settings.errorModes[v]}</strong>
                  <span id={`errmode-${v}`} className="muted">
                    {t.settings.errorModeHints[v]}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>

          <div className={styles.grid}>
            <div className="field">
              <label htmlFor="layout">{t.settings.layout}</label>
              <select
                id="layout"
                className="input"
                value={s.layoutId}
                onChange={(e) => updateSettings({ layoutId: e.target.value })}
              >
                {Object.values(layouts).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="language">{t.settings.language}</label>
              <select id="language" className="input" value={s.language} disabled>
                <option value="de">{t.settings.languages.de}</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <DataSection />
    </section>
  );
}
