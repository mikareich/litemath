# Decisions

LaTeX-Klammer-Scope nennt nur runde Klammern, das Modell weitere Paare -> Parser und Editor akzeptieren nur runde Klammern; Renderer und Serializer unterstützen alle modellierten Paare -> Der abschließende LaTeX-Scope bleibt strikt, programmatisch erzeugte gültige Modellwerte bleiben darstellbar.
Strukturelle Token benötigen einen `value`, dessen Bedeutung nicht festgelegt ist -> Öffnungs-/Trenn-/Schließ-Token verwenden kanonische LaTeX-Delimiter -> Backend-Verbraucher erhalten stabile, aussagekräftige Werte.
`^` oder `_` ohne Vorgänger hat keine implizite Basis -> Eingabe wird ignoriert -> `SupSub` setzt laut Datenmodell zwingend einen Vorgänger voraus.
Horizontale Reihenfolge kombinierter Skripte ist nicht definiert -> Superscript wird vor Subscript durchlaufen -> Entspricht der kanonischen Serializer-Reihenfolge.
Backspace-Auflösung an Feldgrenzen ist für Geschwisterfelder mehrdeutig -> Gesamte Struktur wird in Leserichtung flach in die Eltern-Row gehoben und kein nicht-leerer Inhalt verworfen -> Datenerhalt hat Vorrang.
Ungültige kontrollierte Wrapper-Werte könnten den bestehenden Editor löschen -> Fehler werden an den Aufrufer weitergegeben und das bestehende Modell bleibt atomar erhalten -> Parserfehler bleiben sichtbar und Daten gehen nicht verloren.
Bun-Version für Host und Container -> Bun 1.3.14 wird in `packageManager` und Container-Image fest gepinnt -> Reproduzierbare Installation und identische Laufzeit.
Produktions-Container könnte den Bun-Demoserver ausführen oder statische Dateien ausliefern -> Multi-Stage-Build mit Bun und schlankem Nginx-Runtime-Image auf Port 80 -> Die Anwendung ist nach dem Build vollständig statisch und entspricht so Vercels Container-Image-Empfehlung.
