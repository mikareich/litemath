import type { EditorCommand, LiteMathInput } from "./editor";

export type Key = {
  label: string;
  latex?: string;
  command?: EditorCommand;
  aria: string;
  span?: number;
};

export type KeyboardLayout = {
  tabs: { id: string; label: string; rows: Key[][] }[];
};

export class VirtualKeyboard {
  private activeTab: string;

  constructor(readonly element: HTMLElement, private readonly engine: LiteMathInput, private layout: KeyboardLayout) {
    if (layout.tabs.length === 0) throw new Error("Keyboard layout requires at least one tab");
    this.activeTab = layout.tabs[0]!.id;
    element.classList.add("lmi-keyboard");
    element.role = "toolbar";
    element.setAttribute("aria-label", "Math keyboard");
    this.render();
  }

  setLayout(layout: KeyboardLayout): void {
    if (layout.tabs.length === 0) throw new Error("Keyboard layout requires at least one tab");
    this.layout = layout;
    this.activeTab = layout.tabs[0]!.id;
    this.render();
  }

  destroy(): void {
    this.element.replaceChildren();
    this.element.classList.remove("lmi-keyboard");
    this.element.removeAttribute("role");
    this.element.removeAttribute("aria-label");
  }

  private render(): void {
    const tabs = document.createElement("div");
    tabs.className = "lmi-keyboard-tabs";
    tabs.role = "tablist";
    for (const tab of this.layout.tabs) {
      const button = document.createElement("button");
      button.className = `lmi-keyboard-tab${tab.id === this.activeTab ? " lmi-keyboard-tab-active" : ""}`;
      button.type = "button";
      button.role = "tab";
      button.textContent = tab.label;
      button.setAttribute("aria-label", tab.label);
      button.setAttribute("aria-selected", String(tab.id === this.activeTab));
      const activate = () => {
        this.activeTab = tab.id;
        this.render();
        this.engine.focus();
      };
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        activate();
      });
      button.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        activate();
      });
      tabs.append(button);
    }

    const panel = document.createElement("div");
    panel.className = "lmi-keyboard-panel";
    panel.role = "group";
    const active = this.layout.tabs.find((tab) => tab.id === this.activeTab)!;
    panel.setAttribute("aria-label", active.label);
    for (const row of active.rows) {
      const rowElement = document.createElement("div");
      rowElement.className = "lmi-keyboard-row";
      for (const key of row) rowElement.append(this.renderKey(key));
      panel.append(rowElement);
    }
    this.element.replaceChildren(tabs, panel);
  }

  private renderKey(key: Key): HTMLButtonElement {
    const button = document.createElement("button");
    button.className = "lmi-key";
    button.type = "button";
    button.role = "button";
    button.textContent = key.label;
    button.setAttribute("aria-label", key.aria);
    if (key.span) button.style.setProperty("--lmi-key-span", String(key.span));
    const activate = () => {
      if (key.command) this.engine.execute(key.command);
      else if (key.latex !== undefined) this.engine.insertLatex(key.latex);
      this.engine.focus();
    };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      activate();
    });
    button.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activate();
    });
    return button;
  }
}
