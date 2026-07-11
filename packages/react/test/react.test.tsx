import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiteMathInput as Engine, PRESET_BASIC } from "@litemath/core";
import { LiteMathInput } from "../src";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("React LiteMathInput", () => {
  let host: HTMLDivElement;
  let root: Root;
  beforeEach(() => { host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); });

  it("synchronizes input, output, submit, and the engine ref", () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const ref = { current: null as Engine | null };
    act(() => root.render(<LiteMathInput ref={ref} value="x" onChange={onChange} onSubmit={onSubmit} keyboardLayout={PRESET_BASIC} />));
    expect(host.querySelector(".lmi-live-region")!.textContent).toBe("x");
    act(() => host.querySelector<HTMLElement>(".lmi-editor")!.dispatchEvent(new KeyboardEvent("keydown", { key: "2", bubbles: true })));
    expect(onChange).toHaveBeenLastCalledWith("x2");
    act(() => ref.current!.execute("submit"));
    expect(onSubmit).toHaveBeenCalledWith("x2");
    expect(ref.current).toBeInstanceOf(Engine);
  });
});
