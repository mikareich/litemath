import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiteMathInput, PRESET_ALGEBRA, PRESET_ANALYSIS, PRESET_BASIC, VirtualKeyboard, type KeyboardLayout } from "../src";

describe("VirtualKeyboard", () => {
  let editorHost: HTMLDivElement;
  let keyboardHost: HTMLDivElement;
  let engine: LiteMathInput;
  let keyboard: VirtualKeyboard | undefined;

  beforeEach(() => {
    editorHost = document.createElement("div");
    keyboardHost = document.createElement("div");
    document.body.append(editorHost, keyboardHost);
    engine = new LiteMathInput(editorHost);
  });

  afterEach(() => {
    keyboard?.destroy();
    engine.destroy();
    editorHost.remove(); keyboardHost.remove();
  });

  const press = (aria: string): Event => {
    const event = new Event("pointerdown", { bubbles: true, cancelable: true });
    keyboardHost.querySelector<HTMLElement>(`[aria-label="${aria}"]`)!.dispatchEvent(event);
    return event;
  };

  it.each([
    ["basic", PRESET_BASIC],
    ["algebra", PRESET_ALGEBRA],
    ["analysis", PRESET_ANALYSIS],
  ])("renders the %s preset", (_name, preset) => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, preset);
    expect(keyboardHost.querySelectorAll(".lmi-key").length).toBeGreaterThan(0);
  });

  it("inserts latex on pointerdown", () => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_ALGEBRA);
    press("Pi");
    expect(engine.getLatex()).toBe("\\pi");
  });

  it("executes structure commands", () => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_ALGEBRA);
    press("Fraction");
    expect(engine.getLatex()).toBe("\\frac{}{}");
  });

  it("activates keys with Enter", () => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_BASIC);
    keyboardHost.querySelector<HTMLElement>('[aria-label="7"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(engine.getLatex()).toBe("7");
  });

  it("executes backspace", () => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_BASIC);
    press("7"); press("Backspace");
    expect(engine.getLatex()).toBe("");
  });

  it("dispatches submit", () => {
    const listener = vi.fn();
    engine.addEventListener("submit", listener);
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_BASIC);
    press("Submit expression");
    expect(listener).toHaveBeenCalledOnce();
  });

  it("prevents pointer defaults and restores focus", () => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_BASIC);
    const event = press("7");
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(editorHost.querySelector(".lmi-editor"));
  });

  it("switches tabs on pointerdown", () => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_ALGEBRA);
    press("Relations");
    expect(keyboardHost.querySelector('[role="tab"][aria-selected="true"]')!.textContent).toBe("Relations");
    expect(keyboardHost.querySelector('[aria-label="Not equal"]')).not.toBeNull();
  });

  it("switches tabs with Space", () => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_ALGEBRA);
    keyboardHost.querySelector<HTMLElement>('[aria-label="Relations"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    expect(keyboardHost.querySelector('[aria-selected="true"]')!.textContent).toBe("Relations");
  });

  it("sets toolbar, group, button, and tab ARIA", () => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_ALGEBRA);
    expect(keyboardHost.getAttribute("role")).toBe("toolbar");
    expect(keyboardHost.querySelector('[role="group"]')).not.toBeNull();
    expect(keyboardHost.querySelector('[role="button"][aria-label="Power"]')).not.toBeNull();
    expect(keyboardHost.querySelector('[role="tablist"]')).not.toBeNull();
  });

  it("applies key spans through a CSS variable", () => {
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_BASIC);
    expect((keyboardHost.querySelector('[aria-label="Submit expression"]') as HTMLElement).style.getPropertyValue("--lmi-key-span")).toBe("2");
  });

  it("can replace its layout", () => {
    const custom: KeyboardLayout = { tabs: [{ id: "custom", label: "Custom", rows: [[{ label: "z", latex: "z", aria: "Zed" }]] }] };
    keyboard = new VirtualKeyboard(keyboardHost, engine, PRESET_BASIC);
    keyboard.setLayout(custom); press("Zed");
    expect(engine.getLatex()).toBe("z");
  });

  it("rejects an empty layout", () => {
    expect(() => new VirtualKeyboard(keyboardHost, engine, { tabs: [] })).toThrow("at least one tab");
  });
});
