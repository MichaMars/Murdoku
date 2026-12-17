# Mordsrätsel

Logikrätsel für Detektive als Web-App für iPhone, iPad und Mac. Ein Grundriss mit Räumen und Möbeln, eine Handvoll Verdächtiger, ein Opfer – und nur eine Person war mit dem Opfer allein im Raum.

**Besonderheit:** Mehrere Spieler lösen nacheinander auf einem Gerät denselben Fall auf Zeit. Die Uhr stoppt erst, wenn Plan *und* Anklage stimmen; jeder Fehlversuch kostet 30 Sekunden. Pro Fall gibt es eine Rangliste.

**Optik:** Grundriss von oben mit Böden, Wänden und Raumschildern, Möbel als plastische Illustrationen (Licht, Schatten, Tiefe). Jede Person hat ein eigenes, aus dem Namen erzeugtes Gesicht – als Polaroid mit Sprechblase für die Hinweise und als Spielstein auf dem Plan.

**Namen:** Die Verdächtigen heißen der Reihe nach mit A, B, C … (z. B. Anton, Bea, Clara), das Opfer beginnt immer mit O. So ist jeder Buchstabe auf dem Plan sofort zuzuordnen.

**100 Fälle** an zehn Schauplätzen, auf der Startseite nach Schwierigkeit in Reitern sortiert, mit Knopf zum nächsten ungelösten Fall.

**Legende** (was begehbar ist) steckt im kleinen ⓘ-Symbol an der linken oberen Ecke des Plans – antippen oder mit der Maus darüberfahren.

**Am Handy** liegen Plan, Gesichterleiste und die Personenkarten auf einem Bildschirm: Die Karten mit den Hinweisen wischt man waagerecht durch. Wer eine Person antippt, springt direkt zu ihrer Karte. Auf iPad und Mac stehen die Karten als Raster neben dem Plan.

**Werkzeuge beim Spielen:**
- *Setzen* – Person endgültig platzieren (eine Position pro Person).
- *Notiz* – den Anfangsbuchstaben einer Person beliebig oft als Vermutung setzen. Ein Buchstabe steht in der Mitte, mehrere rutschen in die Ecken des Feldes.
- *✕* – ein Feld für alle ausschließen (löscht die Notizen darauf).

> „Mordsrätsel“ ist ein Arbeitstitel. „Murdoku“ ist der Name einer bestehenden Rätselbuch-Reihe – für eine Veröffentlichung im App Store besser einen eigenen Namen verwenden.

## Spielregeln

1. Alle Verdächtigen und das Opfer stehen auf dem Plan, jede Person auf genau einem Feld.
2. In jeder Reihe und jeder Spalte steht genau eine Person.
3. Man steht auf leeren Feldern oder Teppichen oder sitzt auf Stühlen. Tische, Pflanzen und Regale sind tabu.
4. Alle Hinweise stimmen. *Neben* = direkt angrenzend (waagerecht/senkrecht) im selben Raum. *An einer Außenwand* = am Rand des Plans.
5. Der Mörder ist die einzige Person, die mit dem Opfer allein in einem Raum war.

## Starten

Im Projektordner:

```bash
python3 -m http.server 8123
```

Dann im Browser <http://localhost:8123> öffnen.

### Auf iPhone oder iPad

Mac und iPhone müssen im selben WLAN sein. Server für das Netzwerk freigeben:

```bash
python3 -m http.server 8123 --bind 0.0.0.0
```

Die IP-Adresse des Macs anzeigen:

```bash
ipconfig getifaddr en0
```

Auf dem iPhone in Safari `http://<IP-Adresse>:8123` öffnen → Teilen → **Zum Home-Bildschirm**. Danach startet das Spiel wie eine App im Vollbild.

Offline-Betrieb (Service Worker) funktioniert nur über HTTPS, also erst, wenn die Dateien auf einem Webhoster liegen (z. B. GitHub Pages oder Netlify). Spielen lässt es sich auch ohne.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `index.html`, `css/style.css` | Seite und Gestaltung |
| `js/app.js` | Oberfläche: Fälle, Spielfeld, Notizen, Timer, Mehrspieler-Ablauf, Rangliste |
| `js/art.js` | Möbel-Illustrationen (SVG) und Gesichter-Generator |
| `js/engine.js` | Regeln, Hinweistexte und Löser (ohne DOM, auch in Tests nutzbar) |
| `js/generator.js` | Erzeugt Fälle und nimmt nur solche, die eindeutig und ohne Raten lösbar sind |
| `js/puzzles.js` | Die 100 erzeugten Fälle (15 Einsteiger, je 30 Leicht und Mittel, 25 Schwer) – **nicht von Hand bearbeiten** |
| `js/storage.js` | Rangliste und Einstellungen im lokalen Speicher des Geräts |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation auf dem Home-Bildschirm und Offline-Cache |
| `tools/`, `tests/` | Fallgenerator und Tests |

## Fälle erzeugen und testen

Beides läuft mit JavaScriptCore, das auf jedem Mac vorhanden ist – Node.js wird nicht gebraucht.

```bash
tools/generate.sh
```

```bash
tools/test.sh
```

Die Tests prüfen für jeden Fall unter anderem: genau eine Lösung, lösbar ohne Raten, alle Hinweise wahr, Mörder eindeutig und nicht direkt verraten. Anzahl und Schwierigkeit der Fälle stehen in `tools/generate.js`, Schauplätze, Titel und Opfernamen in `js/generator.js`.

Die Fälle `fall-01` bis `fall-18` stammen aus der ersten Version und werden mit festen Seeds immer gleich erzeugt – die Ranglisten hängen an diesen IDs. Neue Fälle hinten anhängen, bestehende IDs nie umbauen.

Nach Änderungen an Dateien, die offline verfügbar sein sollen, in `sw.js` die Liste `ASSETS` ergänzen und `CACHE` hochzählen.

## Mögliche nächste Schritte

- Online-Mehrspieler mit gemeinsamer Rangliste über Geräte hinweg
- Täglicher Fall (der Generator ist deterministisch über den Seed)
- App Store: mit installiertem Xcode die Web-App in eine native Hülle (WKWebView) packen oder die Engine nach Swift/SwiftUI portieren
