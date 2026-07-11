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

---

## Usage

The repository contains `@litemath/core`, `@litemath/react`, and `@litemath/svelte`. The core has no runtime dependencies. Import the structural stylesheet separately so it can be replaced or overridden by an application.

```ts
import { LiteMathInput, PRESET_ALGEBRA, VirtualKeyboard } from "@litemath/core";
import "@litemath/core/theme.css";

const engine = new LiteMathInput(document.querySelector("#editor")!, {
  value: "\\frac{x^{2}+1}{2}",
  ariaLabel: "Answer",
});
const keyboard = new VirtualKeyboard(
  document.querySelector("#keyboard")!,
  engine,
  PRESET_ALGEBRA,
);

engine.addEventListener("change", () => console.log(engine.getLatex()));
engine.addEventListener("submit", () => save(engine.getTokens()));

// On teardown:
keyboard.destroy();
engine.destroy();
```

Run the local playground with `bun run demo` and open `http://localhost:3000`.

## Core API

### `LiteMathInput`

| Member | Description |
| --- | --- |
| `new LiteMathInput(element, options?)` | Mount an editor into an existing element. Options are `value` and `ariaLabel`. |
| `getLatex(): string` | Return canonical LaTeX synchronously. |
| `getTokens(): Token[]` | Return the flat validation token stream synchronously. |
| `setLatex(value): void` | Atomically replace the entire expression. Throws `LatexParseError` without changing the current value when invalid. |
| `insertLatex(value): void` | Parse and insert a supported LaTeX fragment at the cursor. |
| `insertSymbol(name): void` | Insert one supported named symbol. |
| `execute(command): void` | Execute `left`, `right`, `up`, `down`, `backspace`, `submit`, `fraction`, `sqrt`, `sup`, `sub`, or `paren`. |
| `focus(): void` | Focus the textbox container. |
| `destroy(): void` | Remove listeners and generated editor DOM. |

The engine emits `change` after expression mutations and `submit` after Enter or the corresponding command. The host element also receives bubbling custom events whose `detail` is the current LaTeX value. Programmatic `setLatex()` synchronization does not emit `change`. Canonical output inserts a normal LaTeX control-word separator, for example `\pi x`, when a named symbol is followed by a letter.

`LatexParseError.position` is the zero-based source offset at which parsing failed. Unsupported commands and characters are always errors.

### Tokens

Primitive token values are the source character or symbol name. Structural token values are canonical delimiters such as `\frac{`, `}{`, `^{`, `_{`, and `}`. Parenthesis values are the visible opening or closing delimiter.

```ts
type Token = {
  type: "num" | "var" | "op" | "frac-open" | "frac-mid" | "frac-close"
    | "sup-open" | "sup-close" | "sub-open" | "sub-close"
    | "sqrt-open" | "sqrt-close" | "paren-open" | "paren-close" | "symbol";
  value: string;
};
```

## Keyboard

`PRESET_BASIC`, `PRESET_ALGEBRA`, and `PRESET_ANALYSIS` are exported constants. A custom keyboard uses this schema:

```ts
type KeyboardLayout = {
  tabs: Array<{
    id: string;
    label: string;
    rows: Key[][];
  }>;
};

type Key = {
  label: string;
  latex?: string;
  command?: EditorCommand;
  aria: string;
  span?: number;
};
```

Use `latex` for strict parser-supported fragments and `command` for structures or editor actions. `VirtualKeyboard.setLayout()` replaces a mounted layout. Layouts must contain at least one tab.

## React

```tsx
import { useRef, useState } from "react";
import { LiteMathInput } from "@litemath/react";
import { type LiteMathInput as Engine, PRESET_ALGEBRA } from "@litemath/core";

function Formula() {
  const [value, setValue] = useState("x^{2}");
  const engine = useRef<Engine>(null);
  return <LiteMathInput
    ref={engine}
    value={value}
    onChange={setValue}
    onSubmit={(latex) => console.log(latex)}
    keyboardLayout={PRESET_ALGEBRA}
    className="answer-editor"
  />;
}
```

The component is controlled. Core keystrokes do not cause React to render the expression tree; React only receives the new string and synchronizes changed external values.

## Svelte 5

```svelte
<script lang="ts">
  import LiteMathInput from "@litemath/svelte";
  import { PRESET_ALGEBRA } from "@litemath/core";
  let value = $state("x^{2}");
</script>

<LiteMathInput
  bind:value
  keyboardLayout={PRESET_ALGEBRA}
  onchange={(latex) => console.log(latex)}
  onsubmit={(latex) => console.log("submit", latex)}
/>
```

The wrapper uses Svelte 5 Runes and exposes `value` as a bindable prop.

## CSS Classes

Every generated element is in Light DOM and has a stable `lmi-*` class.

| Class | Element or purpose |
| --- | --- |
| `.lmi-root` | Core editor mount |
| `.lmi-editor` | Focusable ARIA textbox |
| `.lmi-row` | Root or argument row |
| `.lmi-char`, `.lmi-symbol` | Primitive rendered values |
| `.lmi-fraction` | Fraction grid |
| `.lmi-numerator`, `.lmi-denominator` | Fraction fields |
| `.lmi-supsub`, `.lmi-sup`, `.lmi-sub` | Script container and fields |
| `.lmi-sqrt`, `.lmi-radical`, `.lmi-radicand` | Square-root structure |
| `.lmi-paren`, `.lmi-paren-open`, `.lmi-paren-close` | Parenthesis structure |
| `.lmi-cursor` | Visible insertion cursor |
| `.lmi-placeholder` | Empty-field indicator |
| `.lmi-mobile-input` | Visually hidden mobile input bridge |
| `.lmi-live-region` | Visually hidden LaTeX live region |
| `.lmi-keyboard` | Keyboard toolbar mount |
| `.lmi-keyboard-tabs`, `.lmi-keyboard-tab` | Tab list and tab button |
| `.lmi-keyboard-tab-active` | Selected keyboard tab |
| `.lmi-keyboard-panel`, `.lmi-keyboard-row` | Active key panel and rows |
| `.lmi-key` | Virtual key; `--lmi-key-span` controls width |
| `.lmi-react`, `.lmi-react-editor`, `.lmi-react-keyboard` | React wrapper containers |
| `.lmi-svelte`, `.lmi-svelte-editor`, `.lmi-svelte-keyboard` | Svelte wrapper containers |

`packages/core/theme.css` only supplies structural layout, neutral controls, cursor animation, the required math-font fallback, and 44 px touch targets. The OLED demo in `demo/demo.css` demonstrates complete external overrides.

## Development

Open the repository as a Dev Container to use the pinned Bun 1.3.14 environment. The container installs from `bun.lock` with `bun install --frozen-lockfile`, keeps the Bun cache in a named volume, and forwards port 3000.

```sh
bun install --frozen-lockfile
bun run verify
bun run build
bun run demo
```

`bun run verify` runs strict type checks, all Vitest/happy-dom tests, and the mandatory minified+gzip core size check. `bun run size` always prints the current byte and KiB values and exits nonzero above 25,600 bytes.

## Production Docker

`bun run build:production` builds every package and assembles a self-contained static site in `dist-demo/`. The production container uses Bun only in its build stage and serves that directory from Nginx on port 80.

```sh
docker build -f Dockerfile.vercel -t litemath:production .
docker run --rm -p 3000:80 litemath:production
```

Open `http://localhost:3000`. The image exposes `/healthz` for container health checks. It contains only Nginx and the production assets; workspace sources, tests, development dependencies, and `node_modules` remain in the discarded build stage.

For non-container hosting, the corresponding commands are:

```sh
bun run build:production
bun run start
```

The Bun start command serves the repository layout on `PORT`, defaulting to 3000. The Docker image starts Nginx directly and does not use the package `start` script.

## Vercel Container Deployment

Vercel automatically detects the root-level `Dockerfile.vercel`, builds it as an OCI image, stores it in Vercel Container Registry, and routes project traffic to the resulting Vercel Function. Container Images permission must be available for the Vercel account and project.

No dashboard Build Command, Start Command, Output Directory, or `PORT` variable is required. Use the `Other` framework preset and leave previous build overrides empty. The image listens on Vercel's default container port 80.

Deploy by connecting the Git repository or with the Vercel CLI:

```sh
vercel deploy
```

Local Vercel emulation is available through `vercel dev` when the Vercel CLI, Docker CLI, and Docker daemon are installed.

Vercel runs the image as an autoscaling Function. Production instances without traffic scale down after five minutes, the filesystem is ephemeral, and a scale-in sends `SIGTERM` with a 30-second grace period. LiteMathInput stores no server-side state, so these constraints require no application changes.
