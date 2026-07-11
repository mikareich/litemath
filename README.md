# LiteMathInput — Agentischer Build-Auftrag

Du arbeitest autonom (Auto-Accept). Stelle KEINE Rückfragen. Triff bei Ambiguität die einfachste Entscheidung, die alle harten Constraints erfüllt, und dokumentiere sie in `DECISIONS.md` (eine Zeile pro Entscheidung: Problem → Entscheidung → Begründung).

## Mission

Baue **LiteMathInput**: eine framework-agnostische mathematische WYSIWYG-Eingabekomponente in purem TypeScript (Zero Runtime Dependencies) mit didaktischer virtueller Tastatur (Khan-Academy-Stil) und dünnen Wrappern für React und Svelte 5.

## Harte Constraints (nicht verhandelbar)

1. **Zero Runtime Dependencies** im Core. Dev-Dependencies (Vitest, esbuild, happy-dom, TypeScript) sind erlaubt.
2. **Light DOM, kein Shadow DOM.** Alle Elemente tragen stabile CSS-Klassen mit Präfix `lmi-` und sind vollständig von außen stylebar.
3. **Bundle-Budget:** Core ≤ 25 KB minified+gzip. Das Budget wird per Script geprüft und ist ein **Build-Fail-Kriterium**, kein Richtwert.
4. **Output:** `getLatex(): string` (standardkonformes LaTeX, kein `\mathop`, kein semantischer Overhead) und `getTokens(): Token[]` (flaches Array für Backend-Validierung). Beide synchron.
5. **Kein `contenteditable`.** Fokussierbarer Container (`tabindex="0"`) + eigene Keydown-Behandlung + verstecktes Input-Element für mobile Tastatur-Events falls nötig.
6. **Kein Canvas, keine Fonts als Dependency.** Rendering via CSS Grid/Flexbox, Schrift: `font-family: "STIX Two Math", "Cambria Math", Georgia, serif` als Fallback-Kette.

## Projekt-Setup

Bun-Monorepo (Workspaces):

```
packages/core/      # @litemath/core — Engine, Editor, Keyboard
packages/react/     # @litemath/react — Wrapper
packages/svelte/    # @litemath/svelte — Wrapper (Svelte 5 Runes)
demo/               # Reines HTML+JS-Playground, importiert core direkt
```

Tooling: TypeScript strict, Vitest + happy-dom für DOM-Tests, esbuild für den Size-Check.

Lege in `package.json` (Root) an:

- `verify` = `typecheck && test && size` — **nach jeder Phase ausführen, muss grün sein, bevor die nächste Phase beginnt.**
- `size` = esbuild-Bundle von `packages/core/src/index.ts` (minify) → gzip → Byte-Count; Exit-Code 1 bei > 25600 Bytes. Gib die aktuelle Größe immer aus.

## Fachliche Spezifikation

### Datenmodell (Core)

Baum-Modell mit exakt diesen Node-Typen (nicht mehr):

- `Row` (Sequenz von Nodes; Wurzel und jedes Argument-Feld ist eine Row)
- `Char` (Ziffer, Buchstabe, Operator, Komma/Punkt)
- `Fraction` (num: Row, den: Row)
- `SupSub` (base implizit = Vorgänger; sup?: Row, sub?: Row)
- `Sqrt` (radicand: Row)
- `Paren` (Klammerpaar `()`, `[]`, `{}` oder `||` mit body: Row)
- `Symbol` (benannte Symbole: `pi`, `cdot`, `le`, `ge`, `ne`, `pm`, `infty`, `rightarrow`)

Cursor = Referenz auf (Row, Index). Selektion ist **Nicht-Ziel** (siehe unten).

### LaTeX-Scope (exakt, abschließend)

Serialisierung/Parsing genau für: Ziffern, `a–z A–Z`, `+ - = < > , .`, `\frac{}{}`, `^{}`, `_{}`, `\sqrt{}`, `\left(...\right)` und einfache `(...)` (Parser akzeptiert beides, Serializer emittiert einfache Klammern), `\cdot`, `\pi`, `\le`, `\ge`, `\ne`, `\pm`, `\infty`, `\rightarrow`. Alles außerhalb dieses Scopes: Parser wirft `LatexParseError` mit Position — kein stilles Verschlucken.

### Token-Array

`Token = { type: 'num' | 'var' | 'op' | 'frac-open' | 'frac-mid' | 'frac-close' | 'sup-open' | 'sup-close' | 'sub-open' | 'sub-close' | 'sqrt-open' | 'sqrt-close' | 'paren-open' | 'paren-close' | 'symbol', value: string }` — flache Linearisierung des Baums in Leserichtung.

### Editor-Verhalten (Smarte Trigger)

- `/` → aktueller "Operand" links vom Cursor (zusammenhängende Ziffern/eine Variable/eine geschlossene Klammergruppe) wandert in den Zähler, Cursor springt in den Zähler (leer) bzw. Nenner (wenn Zähler befüllt wurde). Verhalten wie MathQuill.
- `^` → SupSub-Superscript, Cursor hinein. `_` → Subscript, Cursor hinein. Existiert bereits ein SupSub am selben Base, wird das fehlende Feld ergänzt statt ein zweites Node zu erzeugen.
- `(` erzeugt Klammerpaar, Cursor innen; `)` verlässt die aktuelle Klammer, wenn der Cursor darin steht.
- `Backspace` am Anfang eines Feldes: Struktur wird "aufgelöst" (Inhalt in Eltern-Row gehoben), nicht kommentarlos gelöscht, außer das Feld ist leer.

### Cursor-Navigation

- `←`/`→`: lineare Durchquerung inkl. Ein-/Austritt in Strukturen (Bruch: rein in Zähler → Nenner → raus).
- `↑`/`↓`: Zähler↔Nenner-Wechsel im Bruch, Sup↔Sub-Wechsel; sonst kein Effekt.
- Sichtbarer Cursor: blinkendes Element `.lmi-cursor`, leere Felder zeigen Platzhalter-Box `.lmi-placeholder`.

### Virtuelle Tastatur

- Deklaratives JSON-Schema: `KeyboardLayout = { tabs: { id, label, rows: Key[][] }[] }`, `Key = { label, latex?, command?, aria, span? }`.
- Drei mitgelieferte Presets als Konstanten: `PRESET_BASIC` (Grundrechenarten), `PRESET_ALGEBRA` (Terme & Gleichungen), `PRESET_ANALYSIS` (Oberstufe: Potenz, Wurzel, Bruch, e, pi, ln — nur soweit der LaTeX-Scope reicht).
- Dedizierte Pfeiltasten + Backspace + Enter (feuert `submit`-Event).
- Touch-Targets ≥ 44×44 px im Default-CSS; `pointerdown` statt `click` für Latenz, `preventDefault` gegen Fokus-Verlust des Editors.
- ARIA: Tastatur als `role="toolbar"`/Gruppen, jede Taste `role="button"` mit sprechendem `aria-label`; Editor-Container `role="textbox"` + `aria-label`, LaTeX-Wert zusätzlich in verstecktem Live-Region-Element für Screenreader.

### Wrapper

- **React:** kontrollierte Komponente `<LiteMathInput value onChange onSubmit keyboardLayout className />`; `useRef`-Zugriff auf die Engine via `forwardRef`/`useImperativeHandle`. Kein internes Re-Rendering pro Tastendruck des Cores — der Core rendert selbst, React synchronisiert nur `value`.
- **Svelte 5:** Runes-basiert, `bindable` `value`, Events `onchange`/`onsubmit`. Kein Legacy-`export let`-Stil.
- Beide Wrapper < 100 Zeilen. Peer-Dependencies, nicht gebündelt.

## Phasenplan mit Definition of Done

Arbeite die Phasen strikt sequenziell ab. Jede Phase endet mit: `bun run verify` grün + Git-Commit (`feat(phase-N): …`).

**Phase 1 — Modell, Parser, Serializer (nur Logik, kein DOM)**
DoD: ≥ 30 Vitest-Tests, darunter Roundtrip-Tests (`parse(serialize(tree)) ≡ tree`) für alle Node-Typen, verschachtelte Brüche 3 Ebenen tief, Fehlerfälle mit Position. Token-Linearisierung getestet.

**Phase 2 — DOM-Rendering + Editor-Logik**
DoD: happy-dom-Tests für alle Smart-Trigger und die komplette Pfeiltasten-Navigation (mind. 20 Tests, u. a.: `/` nach `3x+1` zieht nur `1` in den Zähler; `→` aus dem Nenner verlässt den Bruch). Demo-Playground zeigt Editor lauffähig. Size-Check grün.

**Phase 3 — Virtuelle Tastatur + Presets**
DoD: Alle drei Presets rendern; Tastendruck-Tests (pointerdown → korrekte Engine-Mutation); ARIA-Attribute per Test verifiziert; Demo um Tastatur mit Tab-Wechsel erweitert.

**Phase 4 — Wrapper + Basis-CSS**
DoD: `react/` und `svelte/` bauen typklean; je ein Smoke-Test (Wert rein → LaTeX raus). `theme.css`: ungestyltes, komplett via `lmi-*`-Klassen überschreibbares Grundgerüst + Beispiel-Override im Demo (Dark/OLED). `README.md` mit API-Referenz, Preset-Doku und CSS-Klassen-Tabelle.

## Nicht-Ziele (nicht implementieren, auch nicht "kurz mit rein")

- Keine Text-Selektion / Copy-Paste von Teilstrukturen (nur Ganzfeld-Paste von LaTeX via `setLatex()`)
- Kein MathML, keine Sprach-Ausgabe von Formeln, kein Undo/Redo
- Keine Matrix-, Integral-, Summen-, Limes-Notation
- Kein IME-/Composition-Handling
- Keine Build-Publishing-Pipeline (npm publish, changesets)

## Abschluss

Am Ende: `bun run verify` final ausführen, Bundle-Größe in KB berichten, `DECISIONS.md` und Testanzahl zusammenfassen. Wenn das Budget überschritten würde, ist Reduktion von Features innerhalb des Scopes **keine** Option — stattdessen Code verdichten (keine Klassen-Hierarchien, Object-Literale, kein toter Code).

