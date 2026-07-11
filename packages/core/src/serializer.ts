import type { MathNode, ParenPair, Row } from "./model";

const delimiters: Record<ParenPair, [string, string]> = {
  "()": ["(", ")"],
  "[]": ["[", "]"],
  "{}": ["\\{", "\\}"],
  "||": ["|", "|"],
};

const serializeNode = (node: MathNode): string => {
  switch (node.type) {
    case "char":
      return node.value;
    case "symbol":
      return `\\${node.name}`;
    case "fraction":
      return `\\frac{${serializeLatex(node.num)}}{${serializeLatex(node.den)}}`;
    case "sqrt":
      return `\\sqrt{${serializeLatex(node.radicand)}}`;
    case "supsub":
      return `${node.sup ? `^{${serializeLatex(node.sup)}}` : ""}${node.sub ? `_{${serializeLatex(node.sub)}}` : ""}`;
    case "paren": {
      const [open, close] = delimiters[node.pair];
      return `${open}${serializeLatex(node.body)}${close}`;
    }
  }
};

export const serializeLatex = (value: Row): string => value.children.map((node, index) => {
  const serialized = serializeNode(node);
  const next = value.children[index + 1];
  return node.type === "symbol" && next?.type === "char" && /[a-zA-Z]/.test(next.value)
    ? `${serialized} `
    : serialized;
}).join("");
