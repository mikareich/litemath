import type { Cursor, Row, SymbolName } from "./model";
import { row } from "./model";
import { moveLeft, moveRight, moveVertical } from "./navigation";
import { backspace, exitParen, insertFraction, insertNode, insertParen, insertScript } from "./operations";
import { parseLatex } from "./parser";
import { renderRow } from "./render";
import { serializeLatex } from "./serializer";
import { getTokens, type Token } from "./tokens";

export type LiteMathOptions = { value?: string; ariaLabel?: string };
export type EditorCommand = "left" | "right" | "up" | "down" | "backspace" | "submit" | "fraction" | "sqrt" | "sup" | "sub" | "paren";

export class LiteMathInput extends EventTarget {
  private model: Row;
  private cursor: Cursor;
  private readonly editor: HTMLDivElement;
  private readonly mobileInput: HTMLInputElement;
  private readonly liveRegion: HTMLSpanElement;

  constructor(readonly element: HTMLElement, options: LiteMathOptions = {}) {
    super();
    this.model = parseLatex(options.value ?? "");
    this.cursor = { row: this.model, index: this.model.children.length };
    element.classList.add("lmi-root");
    this.editor = document.createElement("div");
    this.editor.className = "lmi-editor";
    this.editor.tabIndex = 0;
    this.editor.role = "textbox";
    this.editor.setAttribute("aria-label", options.ariaLabel ?? "Mathematical expression");
    this.mobileInput = document.createElement("input");
    this.mobileInput.className = "lmi-mobile-input";
    this.mobileInput.tabIndex = -1;
    this.mobileInput.inputMode = "text";
    this.mobileInput.setAttribute("aria-label", "Math keyboard input");
    this.liveRegion = document.createElement("span");
    this.liveRegion.className = "lmi-live-region";
    this.liveRegion.setAttribute("aria-live", "polite");
    element.replaceChildren(this.editor, this.mobileInput, this.liveRegion);
    this.editor.addEventListener("keydown", this.onKeydown);
    this.editor.addEventListener("pointerdown", this.onPointerdown);
    this.mobileInput.addEventListener("input", this.onMobileInput);
    this.render();
  }

  getLatex(): string {
    return serializeLatex(this.model);
  }

  getTokens(): Token[] {
    return getTokens(this.model);
  }

  getCursor(): Cursor {
    return this.cursor;
  }

  setLatex(value: string): void {
    const parsed = parseLatex(value);
    this.model = parsed;
    this.cursor = { row: parsed, index: parsed.children.length };
    this.render();
  }

  insertLatex(value: string): void {
    const parsed = parseLatex(value);
    this.cursor.row.children.splice(this.cursor.index, 0, ...parsed.children);
    this.cursor = { row: this.cursor.row, index: this.cursor.index + parsed.children.length };
    this.changed();
  }

  insertSymbol(name: SymbolName): void {
    this.cursor = insertNode(this.cursor, { type: "symbol", name });
    this.changed();
  }

  execute(command: EditorCommand): void {
    const before = this.getLatex();
    if (command === "left") this.cursor = moveLeft(this.model, this.cursor);
    else if (command === "right") this.cursor = moveRight(this.model, this.cursor);
    else if (command === "up" || command === "down") this.cursor = moveVertical(this.model, this.cursor, command);
    else if (command === "backspace") this.cursor = backspace(this.model, this.cursor);
    else if (command === "fraction") this.cursor = insertFraction(this.cursor);
    else if (command === "sup" || command === "sub") this.cursor = insertScript(this.model, this.cursor, command);
    else if (command === "paren") this.cursor = insertParen(this.cursor);
    else if (command === "sqrt") {
      const radicand = row();
      this.cursor.row.children.splice(this.cursor.index, 0, { type: "sqrt", radicand });
      this.cursor = { row: radicand, index: 0 };
    } else if (command === "submit") {
      this.dispatchEvent(new Event("submit"));
      this.element.dispatchEvent(new CustomEvent("submit", { bubbles: true, detail: this.getLatex() }));
    }
    if (command === "submit") return;
    if (before === this.getLatex()) this.render();
    else this.changed();
  }

  focus(): void {
    this.editor.focus();
  }

  destroy(): void {
    this.editor.removeEventListener("keydown", this.onKeydown);
    this.editor.removeEventListener("pointerdown", this.onPointerdown);
    this.mobileInput.removeEventListener("input", this.onMobileInput);
    this.element.replaceChildren();
    this.element.classList.remove("lmi-root");
  }

  private readonly onKeydown = (event: KeyboardEvent): void => {
    const commands: Record<string, EditorCommand> = {
      ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Backspace: "backspace", Enter: "submit",
    };
    const command = commands[event.key];
    if (command) {
      event.preventDefault();
      this.execute(command);
      return;
    }
    if (/^[0-9a-zA-Z+\-=<>,.]$/.test(event.key)) {
      event.preventDefault();
      this.cursor = insertNode(this.cursor, { type: "char", value: event.key });
      this.changed();
    } else if (event.key === "/" || event.key === "^" || event.key === "_" || event.key === "(") {
      event.preventDefault();
      this.execute(event.key === "/" ? "fraction" : event.key === "^" ? "sup" : event.key === "_" ? "sub" : "paren");
    } else if (event.key === ")") {
      event.preventDefault();
      this.cursor = exitParen(this.model, this.cursor);
      this.render();
    }
  };

  private readonly onMobileInput = (): void => {
    const value = this.mobileInput.value;
    this.mobileInput.value = "";
    for (const character of value) this.onKeydown(new KeyboardEvent("keydown", { key: character }));
  };

  private readonly onPointerdown = (event: PointerEvent): void => {
    if (event.pointerType === "touch") this.mobileInput.focus();
  };

  private changed(): void {
    this.render();
    this.dispatchEvent(new Event("change"));
    this.element.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: this.getLatex() }));
  }

  private render(): void {
    this.editor.replaceChildren(renderRow(this.model, this.cursor));
    this.liveRegion.textContent = this.getLatex();
  }
}
