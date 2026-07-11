import type { Cursor, MathNode, ParenPair, Row, SymbolName } from "./model";

const symbols: Record<SymbolName, string> = {
  pi: "π", cdot: "·", le: "≤", ge: "≥", ne: "≠", pm: "±", infty: "∞", rightarrow: "→",
};
const parens: Record<ParenPair, [string, string]> = {
  "()": ["(", ")"], "[]": ["[", "]"], "{}": ["{", "}"], "||": ["|", "|"],
};

const element = (className: string, text?: string): HTMLSpanElement => {
  const value = document.createElement("span");
  value.className = className;
  if (text !== undefined) value.textContent = text;
  return value;
};

const renderNode = (node: MathNode, cursor: Cursor): HTMLElement => {
  if (node.type === "char") return element("lmi-char", node.value);
  if (node.type === "symbol") return element("lmi-symbol", symbols[node.name]);
  if (node.type === "fraction") {
    const value = element("lmi-fraction");
    const num = element("lmi-numerator");
    const den = element("lmi-denominator");
    num.append(renderRow(node.num, cursor));
    den.append(renderRow(node.den, cursor));
    value.append(num, den);
    return value;
  }
  if (node.type === "sqrt") {
    const value = element("lmi-sqrt");
    value.append(element("lmi-radical", "√"));
    const radicand = element("lmi-radicand");
    radicand.append(renderRow(node.radicand, cursor));
    value.append(radicand);
    return value;
  }
  if (node.type === "supsub") {
    const value = element("lmi-supsub");
    if (node.sup) {
      const sup = element("lmi-sup");
      sup.append(renderRow(node.sup, cursor));
      value.append(sup);
    }
    if (node.sub) {
      const sub = element("lmi-sub");
      sub.append(renderRow(node.sub, cursor));
      value.append(sub);
    }
    return value;
  }
  const [openText, closeText] = parens[node.pair];
  const value = element("lmi-paren");
  value.append(element("lmi-paren-open", openText), renderRow(node.body, cursor), element("lmi-paren-close", closeText));
  return value;
};

export const renderRow = (value: Row, cursor: Cursor): HTMLElement => {
  const output = element("lmi-row");
  if (value.children.length === 0) output.append(element("lmi-placeholder"));
  for (let index = 0; index <= value.children.length; index++) {
    if (cursor.row === value && cursor.index === index) output.append(element("lmi-cursor"));
    const node = value.children[index];
    if (node) output.append(renderNode(node, cursor));
  }
  return output;
};
