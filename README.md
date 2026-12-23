# Feld für Feld – Schach lernen vom ersten Zug an

Interaktive Schach-Lernplattform auf Deutsch (React, TypeScript, Tailwind CSS).

## Zwei Fassungen

1. **In Claude** (Artefakt): Fortschritt wird privat im Claude-Konto gespeichert, der KI-Schachlehrer funktioniert.
2. **Selbst gehostet als App** (Ordner `pwa/`): lässt sich auf dem iPhone oder Android-Handy zum Home-Bildschirm hinzufügen und läuft danach auch **offline**. Fortschritt wird lokal im Browser gespeichert. Der KI-Lehrer braucht Claude und zeigt hier nur einen Hinweis; der Stellungs-Check ohne KI funktioniert.

## Als App aufs Handy (ohne Programmieren)

1. Den Ordner `pwa/` bei einem Webhoster mit HTTPS hochladen, zum Beispiel GitHub Pages oder Netlify.
2. Die Adresse auf dem iPhone in **Safari** öffnen → **Teilen** → **Zum Home-Bildschirm**. Auf Android in Chrome: Menü → **App installieren**.
3. Fortschritt aus der Claude-Fassung übernehmen: dort unter *Einstellungen → Sicherungscode* kopieren und in der App unter *Code einfügen* wiederherstellen.

## Entwickeln

```bash
npm install
npm run build       # Fassung für Claude → dist/
npm run build:pwa   # installierbare Offline-App → pwa/
npm test            # Regel-Engine (Perft), Computergegner, Lektionen, Aufgaben
npm run test:inhalte  # Stufen 3–7: Stellungen, Ziele, Zugfolgen; alle Spielaufgaben mit der Engine durchgespielt
```

## Aufbau

- `src/chess/core.ts` – eigene Regel-Engine (0x88-Brett): alle FIDE-Regeln inkl. Rochade, en passant, Umwandlung, Patt, dreifache Wiederholung, 50-Züge-Regel, ungenügendes Material. Geprüft mit den Standard-Perft-Stellungen.
- `src/chess/engine.ts` – Computergegner (Alpha-Beta-Suche, 5 Spielstärken), läuft im Web Worker (`worker.ts`).
- `src/content/` – Lernpfad mit 7 Stufen und 66 Lektionen (`stage1.ts` … `stage7.ts`), Taktikaufgaben, Lexikon.
  - Übungsarten: Info, Antippen, Felder finden, Ziehen mit Ziel (`move`), geführte Zugfolgen mit Gegnerantworten (`line`, z. B. Eröffnungen und Kombinationen) und Spielaufgaben gegen den Computer (`play`: mattsetzen, umwandeln, Material gewinnen, Stellung halten).
  - `playrules.ts` – Regeln für Spielaufgaben, gemeinsam für App und Tests.
- `src/screens/` – Start, Lernpfad, Lektion, Spielen, Taktik, Schach verstehen, Lehrer, Statistik, Einstellungen.
- `src/ui/` – Schachbrett, eigene Figurengrafiken, Bausteine. Figuren-Animationen (Bogen-Flug, Schlag-Effekt, umkippender König bei Matt, kreisendes Brett beim Drehen) laufen über die Web Animations API und schalten sich bei „Animationen aus“ bzw. „Bewegung reduzieren“ ab.

Schrift: DM Sans (SIL Open Font License, siehe `assets/schrift-lizenz.txt`).
