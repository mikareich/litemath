import type { MathNode, Row } from "./model";

export type Token = {
  type:
    | "num"
    | "var"
    | "op"
    | "frac-open"
    | "frac-mid"
    | "frac-close"
    | "sup-open"
    | "sup-close"
    | "sub-open"
    | "sub-close"
    | "sqrt-open"
    | "sqrt-close"
    | "paren-open"
    | "paren-close"
    | "symbol";
  value: string;
};

const parens = { "()": ["(", ")"], "[]": ["[", "]"], "{}": ["{", "}"], "||": ["|", "|"] } as const;

const appendNode = (node: MathNode, output: Token[]): void => {
  switch (node.type) {
    case "char":
      output.push({ type: /\d/.test(node.value) ? "num" : /[a-zA-Z]/.test(node.value) ? "var" : "op", value: node.value });
      break;
    case "symbol":
      output.push({ type: "symbol", value: node.name });
      break;
    case "fraction":
      output.push({ type: "frac-open", value: "\\frac{" });
      appendRow(node.num, output);
      output.push({ type: "frac-mid", value: "}{" });
      appendRow(node.den, output);
      output.push({ type: "frac-close", value: "}" });
      break;
    case "sqrt":
      output.push({ type: "sqrt-open", value: "\\sqrt{" });
      appendRow(node.radicand, output);
      output.push({ type: "sqrt-close", value: "}" });
      break;
    case "supsub":
      if (node.sup) {
        output.push({ type: "sup-open", value: "^{" });
        appendRow(node.sup, output);
        output.push({ type: "sup-close", value: "}" });
      }
      if (node.sub) {
        output.push({ type: "sub-open", value: "_{" });
        appendRow(node.sub, output);
        output.push({ type: "sub-close", value: "}" });
      }
      break;
    case "paren": {
      const [open, close] = parens[node.pair];
      output.push({ type: "paren-open", value: open });
      appendRow(node.body, output);
      output.push({ type: "paren-close", value: close });
      break;
    }
  }
};

const appendRow = (value: Row, output: Token[]): void => {
  for (const node of value.children) appendNode(node, output);
};

export const getTokens = (value: Row): Token[] => {
  const output: Token[] = [];
  appendRow(value, output);
  return output;
};
