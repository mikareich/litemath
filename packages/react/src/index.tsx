import { LiteMathInput as Engine, VirtualKeyboard, type KeyboardLayout } from "@litemath/core";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";

export type LiteMathInputProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  keyboardLayout?: KeyboardLayout;
  className?: string;
  ariaLabel?: string;
  style?: CSSProperties;
};

export const LiteMathInput = forwardRef<Engine, LiteMathInputProps>(function LiteMathInput(
  { value, onChange, onSubmit, keyboardLayout, className, ariaLabel, style },
  ref,
) {
  const editorHost = useRef<HTMLDivElement>(null);
  const keyboardHost = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine>(null);
  const keyboardRef = useRef<VirtualKeyboard>(null);
  const callbacks = useRef({ onChange, onSubmit });
  const [engine, setEngine] = useState<Engine>();
  callbacks.current = { onChange, onSubmit };

  useEffect(() => {
    const instance = new Engine(editorHost.current!, { value, ...(ariaLabel ? { ariaLabel } : {}) });
    const change = () => callbacks.current.onChange(instance.getLatex());
    const submit = () => callbacks.current.onSubmit?.(instance.getLatex());
    instance.addEventListener("change", change);
    instance.addEventListener("submit", submit);
    engineRef.current = instance;
    if (keyboardLayout) keyboardRef.current = new VirtualKeyboard(keyboardHost.current!, instance, keyboardLayout);
    setEngine(instance);
    return () => {
      keyboardRef.current?.destroy();
      instance.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (engineRef.current && engineRef.current.getLatex() !== value) engineRef.current.setLatex(value);
  }, [value]);

  useEffect(() => {
    if (!engineRef.current) return;
    if (keyboardLayout && keyboardRef.current) keyboardRef.current.setLayout(keyboardLayout);
    else if (keyboardLayout) keyboardRef.current = new VirtualKeyboard(keyboardHost.current!, engineRef.current, keyboardLayout);
    else if (keyboardRef.current) { keyboardRef.current.destroy(); keyboardRef.current = null; }
  }, [keyboardLayout]);

  useImperativeHandle(ref, () => engine!, [engine]);
  return <div className={`lmi-react${className ? ` ${className}` : ""}`} style={style}>
    <div className="lmi-react-editor" ref={editorHost} />
    <div className="lmi-react-keyboard" ref={keyboardHost} />
  </div>;
});
