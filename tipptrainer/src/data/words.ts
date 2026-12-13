/**
 * Häufige deutsche Wörter für den Zufallswort-Modus und „Schwächen üben".
 * Substantive in Großschreibung, alles andere klein.
 */
export const GERMAN_WORDS: readonly string[] = `
der die das und ist nicht ein eine einer sich mit auf für von dem den des im auch es an
als wie aus bei nach noch wenn nur über so zu zum zur vor durch man aber oder wir ihr sie
er was wer wo hier dort heute morgen gestern immer schon sehr viel mehr wenig alle jeder
kann muss soll will darf mag wird wurde haben sein werden machen gehen kommen sehen geben
nehmen finden denken wissen sagen stehen liegen bleiben lassen halten bringen fahren laufen
lesen schreiben spielen arbeiten lernen fragen zeigen glauben brauchen kennen heißen leben
öffnen hören fühlen führen zählen wählen erklären erzählen gehören träumen übernehmen
müssen dürfen können möchten früh spät groß klein gut neu alt lang kurz hoch tief schön
schnell langsam leicht schwer richtig falsch wichtig ruhig laut leise warm kalt hell dunkel
offen frei voll leer klar fremd genau gleich ganz halb fast etwa bald oft nie gern lieber
zwischen unter neben hinter gegen ohne seit während wegen trotz außer bis
natürlich wirklich vielleicht eigentlich plötzlich endlich zusätzlich ungefähr täglich
Zeit Jahr Tag Woche Monat Stunde Minute Abend Nacht Morgen Leben Welt Mensch Frau Mann Kind
Hand Auge Kopf Herz Haus Stadt Land Straße Weg Platz Tür Fenster Tisch Stuhl Bett Zimmer
Küche Garten Baum Wald Berg Fluss Meer Wasser Luft Feuer Erde Himmel Sonne Mond Stern
Wetter Regen Schnee Wind Frühling Sommer Herbst Winter Arbeit Schule Buch Brief Wort Satz
Sprache Frage Antwort Idee Grund Ende Anfang Teil Seite Bild Farbe Musik Lied Spiel Sport
Freund Familie Vater Mutter Bruder Schwester Name Nummer Geld Preis Markt Laden Bäcker
Brot Käse Apfel Kaffee Milch Zucker Essen Glück Freude Ruhe Mühe Größe Höhe Schlüssel
Tastatur Finger Übung Fehler Geduld Erfolg Gedanke Gefühl Gespräch Geschichte Gesellschaft
Wirtschaft Wissenschaft Bildung Zukunft Vergangenheit Gegenwart Möglichkeit Erfahrung
Bedeutung Entscheidung Entwicklung Verbindung Beziehung Ordnung Richtung Lösung Rechnung
Zeitung Nachricht Bahnhof Flughafen Fahrrad Auto Zug Schiff Reise Urlaub Ausflug Brücke
Kirche Rathaus Museum Theater Konzert Fußball Mannschaft Gemüse Obst Süßigkeit Frühstück
Mittag Größe Straßenbahn Häuser Bäume Vögel Bücher Gärten Äpfel Flüsse Wörter Tränen
quer Quelle Qualität Xylofon Yacht Joghurt Jacke Juli Juni Oktober Dezember Pflanze Pflicht
Zweck zwölf Zwiebel Sprung Spaß spitz Strom Strand Schrank Schmuck Schritt Sprache Chance
schließlich gemütlich ausführlich verständlich möglichst übermorgen überall gegenüber
`
  .split(/\s+/)
  .filter(Boolean);
