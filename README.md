# Kaltfront 3D – Vertical Slice

Ein kleiner, abgegrenzter **3D-Test** für das Browser-RTS **Kaltfront** von CryptomanX Games: Sieht Kaltfront in echtem 3D (three.js) besser aus und läuft es trotzdem flüssig im Browser? Das bestehende 2D-Spiel bleibt davon unberührt.

**Spielen:** https://cryptoman-ship-it.github.io/kaltfront-3d-slice/ (läuft direkt im Browser, keine Installation)

## Stand: Etappe A
- Kleine prozedurale Karte (etwa ein Bildschirm): sanfte Hügel, Felsen, Bäume, ein See
- Schräge RTS-Kamera mit Randscrollen, Zoom-Grenzen, Drehen, auf die Karte begrenzt
- Je Seite 5 Infanteristen, 2 Fahrzeuge und 1 Gebäude
- Auswahl per Klick und Rahmen, Auswahlringe, Bewegen per Rechtsklick in Formation mit Abstandhalten; Fahrzeuge drehen sich in Fahrtrichtung und neigen sich mit dem Gelände; Infanterie mit prozeduralem Laufwippen
- Neon-Pop-Look: Toon-Shading mit 3 harten Stufen, Pflaumen-Umriss (#1c0e22), warmes Sonnenlicht mit Echtzeitschatten, violettes Umgebungslicht, leichter Nebel; Cyan #34f2ff für den Widerstand, Rot #ff2a46 für die Maschinen
- FPS-Anzeige oben rechts (mit Draw Calls und Dreiecken)

Noch nicht enthalten (Etappe B/C): Gefecht, Gegner-KI, Sieg/Niederlage, Effekte (Mündungsfeuer, Explosionen, Bloom), Stresstest, Grafikstufen. Die Code-Struktur ist dafür vorbereitet (z. B. Mündungs-Knoten 'muzzle', drehbarer Panzerturm, hp-Felder).

## Steuerung
| Eingabe | Aktion |
|---|---|
| Linksklick | Einheit wählen (Shift: hinzufügen/entfernen) |
| Linke Maustaste ziehen | Rahmenauswahl |
| Rechtsklick | Gewählte Einheiten bewegen |
| WASD / Pfeiltasten / Mauszeiger am Bildrand | Kamera verschieben |
| Mausrad | Zoom |
| Q / E | Kamera drehen |

Steuerbar ist der Widerstand; die Maschinen stehen in Etappe A noch still.

## Modelle und Platzhalter
- Widerstand: Kämpfer, Kampfpanzer (Wanne und Turm getrennt), Kaserne – Export aus den eigenen Kaltfront-Blender-Modellen (assets/models/*.glb). Die Stauchung der alten Sprite-Renderings wird beim Laden zurückgenommen (1 Blender-Einheit = 1 Kachel).
- Maschinen: Jäger – eigenes Modell.
- **Platzhalter:** Das Maschinen-Fahrzeug ("Gleiter") und das Maschinen-Gebäude ("Knoten") sind prozedural aus Grundkörpern gebaut (src/placeholders.js), weil es dafür noch keine Modelle gibt. Sie werden ersetzt, sobald echte Modelle existieren.
- Gelände, Bäume, Felsen und See sind prozedural erzeugt (keine fremden Assets).

## Kämpfer-Modell umschalten
Neben dem Blender-Kämpfer gibt es ein alternatives, bemaltes Modell des Widerstandskämpfers (ein statisches Mesh mit Vertex-Farben, ohne Rig; es nutzt nur das vorhandene Laufwippen). Es ist auf die gleiche Höhe skaliert und blickt in die gleiche Richtung.
- `?fighter=blender` (Standard) oder `?fighter=painted` in der Adresse
- Taste **F** oder der Knopf unten rechts schaltet live um; Auswahl, Bewegung und Schatten bleiben erhalten.

## Technik
Statische Seite ohne Build-Schritt. three.js 0.170.0 wird per Import-Map von jsDelivr geladen. Lokal testen: im Repo-Ordner z. B. `python3 -m http.server` starten und http://localhost:8000/ öffnen. Veröffentlicht wird per GitHub Actions (.github/workflows/pages.yml).

Dateien: src/main.js (Start), src/terrain.js, src/camera.js, src/models.js, src/units.js, src/selection.js, src/look.js, src/placeholders.js, src/hud.js, src/config.js.

## Lizenzen und Credits
- [three.js](https://threejs.org/) – MIT-Lizenz
- Bemalter Kämpfer (assets/models/kaempfer_painted.glb): aus einem Bild per TripoSR erzeugt und mit Vertex-Farben bemalt; TripoSR steht unter der MIT-Lizenz.
- Kaltfront-Modelle und Emblem – © CryptomanX Games
- CC0-Ressourcen: in Etappe A noch keine verwendet. Für spätere Etappen sind nur CC0-Quellen vorgesehen (Kenney, Poly Haven, ambientCG); sie werden hier einzeln aufgeführt.
