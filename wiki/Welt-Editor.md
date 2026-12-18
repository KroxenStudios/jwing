# Welt-Editor

Nur für Admin- und Entwickler-Konten. Es gibt keine eigene Szene: der Editor fliegt mit einer Dev-Kamera durch die echte Welt und zeichnet nur seine Hilfen dazu. Ohne Gelände (`welt.json`) öffnet er nicht.

## Steuerung
Rechte Maustaste halten und ziehen: umsehen. WASD fliegen, Q/E runter und hoch, Umschalt schnell, Mausrad ändert das Tempo.

## Werkzeuge (linke Leiste)
| Werkzeug | Zweck |
|---|---|
| Grundstück setzen | Plot mit Breite und Tiefe setzen, Vorderseite zeigt nach +z, davor liegt der Parkplatz. Das Gelände darunter wird eingeebnet, Keller bekommen eine Grube |
| Asset setzen | Ordner (Modelle), Objekte, Bäume oder Häuser aus der Hausliste platzieren, mit Größe und Drehung |
| Auswählen | verschieben, Größe und Drehung ändern, löschen (Entf) |
| Gelände formen | Höhen von Hand ändern, ebnet auch Straßen und Plots |
| Gewässer | Seen setzen und ausheben |
| Straßen | Straßenbänder aus Punkten, Breite einstellbar, folgen dem Gelände |
| Boden-Material | Flächen mit Material (zum Beispiel Sand) als Polygon |
| Versionen und Sicherung | Stände der Welt sichern, zurückspielen |

## Assets an Straßen ausrichten
Mit dem Haken „An Straße ausrichten“ dreht sich ein neues Asset mit der Vorderseite zur nächsten Straße (Reichweite 150 m). Beim gewählten Asset gibt es dafür den Knopf „Zur nächsten Straße drehen“. Es dreht nur, der Abstand bleibt.

## Häuser
Unter „Häuser“ werden Häuser aus dem Haus-Editor, dem Ordner `haeuser` oder einer Datei in die Welt-Liste aufgenommen (höchstens eine feste Zahl). Sie stehen als Asset ohne Grundstück: das Gelände wird eingeebnet, Türen sind offene Durchgänge, Keller bleiben im Boden. Admins können das gewählte Haus herunterladen.

## Speichern
„Speichern (Server)“ prüft die Welt und schickt sie an den Konten-Server. Danach lädt das Spiel neu, weil das Gelände unter den Grundstücken eingeebnet wird. Ungespeicherte Änderungen fragt der Editor beim Schließen ab.
