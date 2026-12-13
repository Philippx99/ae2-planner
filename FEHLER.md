# Fehleraudit

## Behobene Fehler

| Datei / Zeile | Problem | Korrektur |
| --- | --- | --- |
| `js/app.js:37–41` | Beim Öffnen der Übersicht wurde vorzeitig zurückgekehrt, bevor das mobile Menü geschlossen wurde. | Menü und `aria-expanded` werden vor dem Routing zurückgesetzt. Regressionstest: `tests/navigation.html`. |
| `js/crafting.js:35–38, 77–89, 114` | Ungültige Rezeptmengen und Produkte sowie überlaufende Zutatenmengen konnten fehlerhafte Ergebnisse oder Laufzeitfehler verursachen; eine eingegebene Menge von 0 war nicht sinnvoll. | Rezeptdaten und Eingaben werden validiert; Überläufe werden als verständlicher Fehler gemeldet. Zyklen werden erkannt. Regressionstest: `tests/crafting.html`. |
| `js/storage.js:2–9` | Eine Ausnahme direkt beim Lesen von `localStorage` lag außerhalb des bisherigen JSON-Parse-Schutzes. | Der Zugriff ist geschützt und liefert bei nicht verfügbarem Speicher eine verständliche Fehlermeldung. Regressionstest: `tests/state.html`. |
| `js/p2p-visual.js`, `js/channels.js`, `css/style.css` | 1. NaN-Fehler in P2P-Ausgängen durch fehlende `payload`-Property im Ausgabemodel behoben und durch Sicheres Rendern mit `number()` abgesichert. 2. Überlappender Text in der Spaltenüberschrift durch flexible Platzierung und Kürzung behoben. 3. Doppelte Endgeräte-Angabe ("Endgeräte: …") entfernt. 4. P2P-Kanalrechnung (`+1` Hauptnetzkanal je Tunnel) und Schwellenwerte (ab 90 % gelb, über 100 % rot) geprüft und für 32, 1, 0 sowie überlaufende Geräte abgesichert. | Alle Kanal- und P2P-Tests erfolgreich durchgeführt. Regressionstest in `tests/channels.html` ergänzt. |

## Geprüfte Module

Alle JavaScript-Module wurden einzeln geprüft:

`app.js`, `channels.js`, `cpu.js`, `crafting.js`, `data.js`, `energy.js`, `layout.js`, `machines.js`, `patterns.js`, `storage-calculator.js`, `storage.js` und `ui.js`.

In den übrigen Modulen wurde bei den geprüften Rechen- und UI-Pfaden kein eindeutiger Fehler festgestellt. Maschinen, Tunnel, Kabelstränge, Speichermedien und CPU-Komponenten werden aufgerundet; Eingaben und Divisoren werden validiert. Die P2P-Prüfung deckt 32 Kanäle je Tunnel und 128 Endgerätekanäle mit vier Tunneln und vier Eingangskanälen ab.

## Verifikation

- Browser-Regressionstests für P2P, Crafting, Navigation, localStorage und Speicherzellen bestanden unter `file://`.
- Alle neun App-Routen zeigten in Chrome keine Konsolenfehler und bei 320, 375, 768 und 1024 px keinen horizontalen Seitenüberlauf.
- Gespeicherte Planungszustände blieben nach einem Seitenreload erhalten.
- Produktionseinstieg sowie Crafting- und Speicherzellen-Regressionstests bestanden unter einem Pages-artigen HTTP-Unterpfad.
