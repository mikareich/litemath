import { mount, tick, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LiteMathInput from "../src/LiteMathInput.svelte";

describe("Svelte LiteMathInput", () => {
  let host: HTMLDivElement;
  let component: ReturnType<typeof mount>;
  beforeEach(() => { host = document.createElement("div"); document.body.append(host); });
  afterEach(async () => { if (component) await unmount(component); host.remove(); });

  it("synchronizes input and output", async () => {
    const onchange = vi.fn();
    component = mount(LiteMathInput, { target: host, props: { value: "x", onchange } });
    await tick();
    expect(host.querySelector(".lmi-live-region")!.textContent).toBe("x");
    host.querySelector<HTMLElement>(".lmi-editor")!.dispatchEvent(new KeyboardEvent("keydown", { key: "2", bubbles: true }));
    await tick();
    expect(onchange).toHaveBeenCalledWith("x2");
  });
});
