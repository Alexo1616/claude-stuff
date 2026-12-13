# Tipptrainer

Web-App zum Lernen und Verbessern des Zehnfingersystems auf deutscher QWERTZ-Tastatur.
Läuft vollständig im Browser, ohne Backend und ohne Konto. Der Fortschritt bleibt lokal gespeichert.

## Start

Voraussetzung: Node.js 18 oder neuer.

```bash
npm install
```

```bash
npm run dev       # Entwicklungsserver auf http://localhost:5173
```

```bash
npm run build     # Typprüfung (tsc) und Produktions-Build nach dist/
```

```bash
npm test          # Unit-Tests (Vitest)
```

Weitere Skripte: `npm run lint` (ESLint), `npm run format` (Prettier), `npm run preview`
(Produktions-Build lokal ansehen).

## Funktionen

- **Üben**: großer Übungstext, Live-Anzeige (Anschläge/Min., WPM, Genauigkeit, Zeit),
  virtuelle Tastatur mit Fingerfarben, Shift der Gegenhand und AltGr-Hervorhebung, Handgrafik.
  Die Zeit startet mit dem ersten Anschlag. `Esc` bricht ab, `Strg+Enter` startet neu.
- **Textquellen**: gemeinfreie Bibliothek, eigene Texte (anlegen, bearbeiten, löschen,
  `.txt`-Import), Zufallswörter, „Schwächen üben“. Länge als Abschnitt, N Wörter oder 1/2/5 Minuten.
- **Textaufbereitung**: Satzzeichen und Zahlen ein/aus, alles klein, lange Texte in Abschnitte teilen.
  Typografische Zeichen („“ » – …) werden automatisch in tippbare Zeichen umgewandelt.
- **Statistik**: Verlauf (Tempo, Genauigkeit), Heatmap (Fehlerquote/Anschlagzeit), Problemtasten,
  Problemwörter, Bestwerte, Ø der letzten 10, Gesamtzeit, Tage in Folge, letzte Übungen.
- **Daten**: JSON-Backup exportieren/importieren (zusammenführen oder ersetzen), Zurücksetzen
  mit Sicherheitsabfrage.
- **Einstellungen**: Hell/Dunkel/System, Schriftgröße und -art, Tastatur und Hände ein/aus,
  Fehlerverhalten („Fehler korrigieren erforderlich“ oder „Weiterlaufen“), Tastaturgeräusche.

### Kennzahlen

| Kennzahl       | Definition                                                               |
| -------------- | ------------------------------------------------------------------------ |
| Anschläge/Min. | korrekt getippte Zeichen pro Minute aktiver Tippzeit (netto)             |
| WPM            | Anschläge/Min. ÷ 5 (5 Zeichen = 1 Wort)                                  |
| Genauigkeit    | fehlerfreie Anschläge ÷ alle Anschläge × 100                             |
| Zeit           | aktive Zeit ab dem ersten Anschlag; Lücken über 4 s zählen höchstens 4 s |
| Anschlagzeit   | Abstand zum vorherigen Anschlag, nur bei fehlerfreien Erstversuchen      |

Großbuchstaben mit Shift und AltGr-Zeichen zählen als ein Anschlag. Bei Fokusverlust wird pausiert,
und die Pause zählt nicht zur Zeit.

## Architektur

```
src/
├─ core/                   Reine Logik ohne React und DOM (vollständig getestet)
│  ├─ typingEngine.ts      Zustand, Fehlerbehandlung, Timing, Kennzahlen
│  ├─ keyboardLayout.ts    Layout-Datenmodell, Zeichen → Tasten/Finger/Modifier
│  ├─ layouts/             Layouts als Daten (deQwertz.ts) und Registry (index.ts)
│  ├─ stats.ts             Auswertungen: Bestwerte, Serie, Verlauf, Heatmap, Problemtasten
│  ├─ textProcessing.ts    Normalisierung, Optionen, Abschnitte
│  ├─ textGenerator.ts     Zufallswörter, Schwächen-Übungen (seedbarer Zufall)
│  ├─ practice.ts          Übungsanfrage → konkreter Übungstext
│  └─ types.ts             gemeinsame Datentypen (Session, Text, Einstellungen, Backup)
├─ storage/
│  ├─ storageAdapter.ts    asynchrone Key-Value-Schnittstelle + localStorage-/Memory-Adapter
│  └─ repository.ts        fachliche Speicherschicht, Backup-Export/-Import, Validierung
├─ hooks/useTypingSession.ts   verbindet Engine mit Tastaturereignissen
├─ state/                  App-Daten-Context (lädt/speichert über das Repository)
├─ components/             Tastatur (SVG), Hände, Textanzeige, Ergebnis, Dialoge
├─ views/                  Üben, Texte, Statistik, Einstellungen
├─ data/                   Textbibliothek, Wortliste
└─ i18n/de.ts              alle Oberflächentexte zentral
```

**Datenfluss:** `views` → `useTypingSession` → `typingEngine` (reine Funktionen, die
`performance.now()` als Parameter bekommen). Nach dem Ende erzeugt `stats.buildSessionRecord`
den Datensatz, den der Context über `Repository` → `StorageAdapter` speichert.

**Eingabe:** Verglichen wird `event.key`, also das erzeugte Zeichen. Dadurch funktioniert die Eingabe
unabhängig vom Betriebssystem-Layout. `event.code` und das Layout-Modul dienen nur der Darstellung
(Hervorhebung, Heatmap). Tote Tasten (Akut, Gravis, Zirkumflex) und IME-Komposition laufen über ein verstecktes
Textfeld (`compositionend`/`input`). Autorepeat wird ignoriert. AltGr (unter Windows Strg+Alt) wird
nicht als Shortcut gewertet.

**Speicher austauschen:** `StorageAdapter` implementieren (z. B. mit IndexedDB) und in
`state/AppDataContext.tsx` bzw. `createDefaultAdapter()` einsetzen. Die Schnittstelle ist bereits
asynchron.

## Erweitern

### Neues Tastaturlayout

1. Datei `src/core/layouts/<name>.ts` anlegen, nach dem Vorbild von `deQwertz.ts`:
   Zeilen mit `KeyDef`-Einträgen (`code` = `KeyboardEvent.code`, `finger`, `base`/`shift`/`altGr`,
   optional `width`, `deadBase`/`deadShift`, `homing`). Jede Zeile muss 15 Einheiten breit sein.
2. Optional `compositions` für Zeichen über tote Tasten (z. B. `é: ['´', 'e']`).
3. In `src/core/layouts/index.ts` registrieren. Danach erscheint es in den Einstellungen.

Die Tipp-Engine braucht keine Änderung. Tastatur, Hände, Heatmap und Schwächen-Generator arbeiten
automatisch mit dem neuen Layout.

### Neue Texte

- **Bibliothek:** Objekt in `src/data/library.ts` ergänzen (`id`, `title`, `author`, `year`,
  `content`). Nur gemeinfreie Texte verwenden.
- **Wortliste:** Wörter in `src/data/words.ts` ergänzen (Leerzeichen-getrennt).

### Lektionen (geplant)

`SourceKind` in `core/types.ts` um `lesson` erweitern und in `core/practice.ts#buildPractice`
die Lektionstexte liefern. Die Übungsansicht verarbeitet nur `PreparedPractice` und braucht keine
Änderung.

### Weitere Sprache

Datei `src/i18n/<sprache>.ts` mit dem Typ `Messages` anlegen und in `src/i18n/index.ts` eintragen.

## Barrierefreiheit

- Komplett per Tastatur bedienbar, Skip-Link, sichtbarer Fokus, `aria-current` in der Navigation.
- Fehler werden mit Farbe und zusätzlich mit Wellenlinie, Fettdruck und Hintergrund markiert;
  falsche Leerzeichen erscheinen als `·`.
- Fingerfarben auf Basis der Okabe-Ito-Palette (für Farbsehschwächen geeignet), Legende mit
  Fingernummern. Alle Textfarben erfüllen WCAG AA in beiden Modi.
- Diagramme und Heatmap haben Textalternativen für Screenreader.
- Auf schmalen Bildschirmen erscheint ein Hinweis, dass eine physische Tastatur nötig ist.
