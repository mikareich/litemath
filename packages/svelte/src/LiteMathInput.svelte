<script lang="ts">
  import { LiteMathInput as Engine, VirtualKeyboard, type KeyboardLayout } from "@litemath/core";
  import { onMount } from "svelte";

  type Props = {
    value?: string;
    onchange?: (value: string) => void;
    onsubmit?: (value: string) => void;
    keyboardLayout?: KeyboardLayout;
    class?: string;
    ariaLabel?: string;
  };

  let { value = $bindable(""), onchange, onsubmit, keyboardLayout, class: className = "", ariaLabel }: Props = $props();
  let editorHost: HTMLDivElement;
  let keyboardHost: HTMLDivElement;
  let engine: Engine | undefined;
  let keyboard: VirtualKeyboard | undefined;

  onMount(() => {
    engine = new Engine(editorHost, { value, ...(ariaLabel ? { ariaLabel } : {}) });
    const change = () => { value = engine!.getLatex(); onchange?.(value); };
    const submit = () => onsubmit?.(engine!.getLatex());
    engine.addEventListener("change", change);
    engine.addEventListener("submit", submit);
    if (keyboardLayout) keyboard = new VirtualKeyboard(keyboardHost, engine, keyboardLayout);
    return () => { keyboard?.destroy(); engine?.destroy(); };
  });

  $effect(() => {
    if (engine && engine.getLatex() !== value) engine.setLatex(value);
  });

  $effect(() => {
    if (!engine) return;
    if (keyboardLayout && keyboard) keyboard.setLayout(keyboardLayout);
    else if (keyboardLayout) keyboard = new VirtualKeyboard(keyboardHost, engine, keyboardLayout);
    else if (keyboard) { keyboard.destroy(); keyboard = undefined; }
  });
</script>

<div class="lmi-svelte {className}">
  <div class="lmi-svelte-editor" bind:this={editorHost}></div>
  <div class="lmi-svelte-keyboard" bind:this={keyboardHost}></div>
</div>
