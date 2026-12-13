# AE2 Planer

Ein deutschsprachiges, responsives Planungstool für Applied Energistics 2. Die Anwendung besteht aus reinem HTML, CSS und JavaScript: kein Build-Schritt, keine Dependencies und kein Backend. Planungen werden lokal im Browser gespeichert.

## Werkzeuge

- Rezept-Rechner mit rekursiver Ermittlung der Grundmaterialien
- Kanalplanung mit Beispiel-Kabeln und P2P-Tunneln
- Speicher-Rechner für Item- und Flüssigkeitsmengen
- Pattern-Planer zum lokalen Festhalten von Ein- und Ausgängen
- Maschinen-Rechner für konfigurierbare Produktionsraten
- Crafting-CPU-Planer für Speicherbedarf und Parallelität
- Energie-Rechner mit konfigurierbaren Geräteverbräuchen und Reserve
- Layout-Planer für Netzwerkelemente und ihre Verbindungen

## Starten

`index.html` direkt im Browser öffnen. Die Anwendung verwendet klassische Skripte und ein eingebettetes JSON-Datenabbild, damit auch der Start per `file://` ohne lokalen Webserver funktioniert. Unter `file://` können Browser den Zugriff auf externe JSON-Dateien sperren; deshalb liest die App in diesem Modus die Daten aus `index.html`. Über HTTP(S), zum Beispiel auf GitHub Pages, wird `data/catalog.json` geladen.

Planungswerte und benutzerdefinierte Inhalte werden mit `localStorage` im jeweiligen Browser gespeichert. Sie werden weder synchronisiert noch an einen Server gesendet. Browser können den lokalen Speicher für `file://` unterschiedlich behandeln; für dauerhafte, getrennte Speicherbereiche empfiehlt sich GitHub Pages oder ein anderer HTTP(S)-Aufruf.

## Daten anpassen

`data/catalog.json` enthält die erweiterbaren Rezepte, Kanaldaten, Speicheroptionen, Maschinenraten, CPU-Annahmen, Energieverbräuche und Layout-Elemente. Die Beispielwerte sind ausdrücklich Platzhalter und keine verifizierten AE2-Fakten. Prüfe und passe sie an deine AE2-Version und Serverkonfiguration an, insbesondere:

- Rezeptmengen und Zutaten
- Kanalkapazitäten, P2P-Multiplikator und Kanalbedarf
- Item- und Flüssigkeitskapazitäten
- Maschinen-Produktionsraten
- CPU-Kapazitäten und Parallelitätsannahmen
- Geräte-Leistungsaufnahme in Watt

Für den direkten `file://`-Start muss das JSON im Element `embedded-data` in `index.html` mit `data/catalog.json` übereinstimmen. Bei Änderungen daher beide Datenabbilder aktualisieren. Die Rechner validieren die verwendeten Werte und zeigen bei ungültigen oder fehlenden Konfigurationen eine verständliche Meldung.

## GitHub Pages

1. Öffne im Repository **Settings → Pages**.
2. Wähle bei **Build and deployment** die Bereitstellung **Deploy from a branch**.
3. Wähle den Branch `main` und den Ordner `/(root)`, dann speichere.
4. Öffne nach Abschluss der Bereitstellung die angezeigte Pages-URL.

Es ist weder eine zusätzliche Build-Konfiguration noch ein Build-Schritt nötig. Die Anwendung nutzt relative Pfade, damit CSS, JavaScript und `data/catalog.json` auch unter dem Repository-Unterpfad funktionieren.

## Screenshots

> **Screenshot-Platzhalter – Übersicht:** Hier einen Screenshot der Startseite einfügen.

> **Screenshot-Platzhalter – Rechner:** Hier einen Screenshot eines geöffneten Rechners einfügen.

## Projektstruktur

```text
index.html
css/style.css
js/                 Rechner- und Hilfsmodule
data/catalog.json   Erweiterbare Beispiel- und Konfigurationsdaten
```

AE2 Planer ist ein unabhängiges Fan-Projekt und steht nicht in Verbindung mit den Entwicklern von Applied Energistics 2.
