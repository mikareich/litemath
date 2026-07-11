export type Row = { type: "row"; children: MathNode[] };
export type Char = { type: "char"; value: string };
export type Fraction = { type: "fraction"; num: Row; den: Row };
export type SupSub = { type: "supsub"; sup?: Row; sub?: Row };
export type Sqrt = { type: "sqrt"; radicand: Row };
export type ParenPair = "()" | "[]" | "{}" | "||";
export type Paren = { type: "paren"; pair: ParenPair; body: Row };
export type SymbolName =
  | "pi"
  | "cdot"
  | "le"
  | "ge"
  | "ne"
  | "pm"
  | "infty"
  | "rightarrow";
export type SymbolNode = { type: "symbol"; name: SymbolName };

export type MathNode = Char | Fraction | SupSub | Sqrt | Paren | SymbolNode;
export type Cursor = { row: Row; index: number };

export const row = (children: MathNode[] = []): Row => ({ type: "row", children });
