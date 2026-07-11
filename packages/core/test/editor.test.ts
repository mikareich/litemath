import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LatexParseError, LiteMathInput } from "../src";

describe("LiteMathInput", () => {
  let host: HTMLDivElement;
  let engine: LiteMathInput;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    engine = new LiteMathInput(host);
  });

  afterEach(() => {
    engine.destroy();
    host.remove();
  });

  const key = (value: string): void => {
    host.querySelector<HTMLElement>(".lmi-editor")!.dispatchEvent(new KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true }));
  };

  it("inserts ordinary characters", () => {
    key("3"); key("x"); key("+");
    expect(engine.getLatex()).toBe("3x+");
  });

  it("extracts only the final number for slash", () => {
    engine.setLatex("3x+1"); key("/");
    expect(engine.getLatex()).toBe("3x+\\frac{1}{}");
  });

  it("extracts a contiguous number", () => {
    engine.setLatex("x+123"); key("/");
    expect(engine.getLatex()).toBe("x+\\frac{123}{}");
  });

  it("extracts one variable", () => {
    engine.setLatex("xy"); key("/");
    expect(engine.getLatex()).toBe("x\\frac{y}{}");
  });

  it("extracts a closed parenthesis group", () => {
    engine.setLatex("2(x)"); key("/");
    expect(engine.getLatex()).toBe("2\\frac{(x)}{}");
  });

  it("creates an empty numerator without an operand", () => {
    key("/");
    expect(engine.getLatex()).toBe("\\frac{}{}");
    expect(engine.getCursor().row).toBe((engine.getCursor().row));
  });

  it("creates and combines superscript and subscript", () => {
    key("x"); key("^"); key("2"); key("_"); key("i");
    expect(engine.getLatex()).toBe("x^{2}_{i}");
  });

  it("adds a superscript directly from a subscript", () => {
    key("x"); key("_"); key("i"); key("^"); key("2");
    expect(engine.getLatex()).toBe("x^{2}_{i}");
  });

  it("ignores scripts without a base", () => {
    key("^"); key("_");
    expect(engine.getLatex()).toBe("");
  });

  it("creates and exits parentheses", () => {
    key("("); key("x"); key(")"); key("+");
    expect(engine.getLatex()).toBe("(x)+");
  });

  it("removes the previous character", () => {
    engine.setLatex("12"); key("Backspace");
    expect(engine.getLatex()).toBe("1");
  });

  it.each([
    ["\\frac{12}{34}", "1234"],
    ["\\sqrt{12}", "12"],
    ["(12)", "12"],
    ["x^{2}_{i}", "x2i"],
  ])("preserves content when backspacing after %s", (source, expected) => {
    engine.setLatex(source); key("Backspace");
    expect(engine.getLatex()).toBe(expected);
  });

  it("dissolves a structure at the start of a field", () => {
    engine.setLatex("\\frac{1}{2}"); key("ArrowLeft"); key("ArrowLeft"); key("Backspace");
    expect(engine.getLatex()).toBe("12");
  });

  it("moves from a denominator out of a fraction", () => {
    engine.setLatex("\\frac{1}{2}"); key("ArrowLeft"); key("ArrowRight"); key("+");
    expect(engine.getLatex()).toBe("\\frac{1}{2}+");
  });

  it("moves vertically between fraction fields", () => {
    engine.setLatex("\\frac{1}{2}"); key("ArrowLeft"); key("ArrowUp"); key("x");
    expect(engine.getLatex()).toBe("\\frac{1x}{2}");
  });

  it("moves vertically between script fields", () => {
    engine.setLatex("x^{2}_{i}"); key("ArrowLeft"); key("ArrowUp"); key("3");
    expect(engine.getLatex()).toBe("x^{23}_{i}");
  });

  it("dispatches change events", () => {
    const listener = vi.fn();
    engine.addEventListener("change", listener); key("1");
    expect(listener).toHaveBeenCalledOnce();
  });

  it("dispatches submit events", () => {
    const listener = vi.fn();
    engine.addEventListener("submit", listener); key("Enter");
    expect(listener).toHaveBeenCalledOnce();
  });

  it("bubbles host events with the LaTeX detail", () => {
    const listener = vi.fn();
    document.body.addEventListener("change", listener, { once: true });
    key("x");
    expect(listener.mock.calls[0]![0]).toMatchObject({ detail: "x", bubbles: true });
  });

  it("updates tokens synchronously", () => {
    key("2"); key("x");
    expect(engine.getTokens()).toEqual([{ type: "num", value: "2" }, { type: "var", value: "x" }]);
  });

  it("keeps setLatex atomic on parse errors", () => {
    engine.setLatex("x");
    expect(() => engine.setLatex("\\unknown")).toThrow(LatexParseError);
    expect(engine.getLatex()).toBe("x");
  });

  it("renders a cursor and placeholders", () => {
    key("/");
    expect(host.querySelector(".lmi-cursor")).not.toBeNull();
    expect(host.querySelectorAll(".lmi-placeholder")).toHaveLength(2);
  });

  it("sets textbox accessibility attributes", () => {
    const editor = host.querySelector(".lmi-editor")!;
    expect(editor.getAttribute("role")).toBe("textbox");
    expect(editor.getAttribute("aria-label")).toBe("Mathematical expression");
    expect(host.querySelector(".lmi-live-region")!.getAttribute("aria-live")).toBe("polite");
  });

  it("focuses the editor", () => {
    engine.focus();
    expect(document.activeElement).toBe(host.querySelector(".lmi-editor"));
  });

  it("focuses the mobile bridge after touch input", () => {
    host.querySelector<HTMLElement>(".lmi-editor")!.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
    expect(document.activeElement).toBe(host.querySelector(".lmi-mobile-input"));
  });

  it("inserts a parsed fragment", () => {
    engine.insertLatex("\\sqrt{x}");
    expect(engine.getLatex()).toBe("\\sqrt{x}");
  });
});
