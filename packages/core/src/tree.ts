import type { MathNode, Row } from "./model";

export type ChildField = "num" | "den" | "sup" | "sub" | "radicand" | "body";
export type RowOwner = { node: MathNode; parent: Row; index: number; field: ChildField };

export const childRows = (node: MathNode): [ChildField, Row][] => {
  switch (node.type) {
    case "fraction":
      return [["num", node.num], ["den", node.den]];
    case "supsub": {
      const result: [ChildField, Row][] = [];
      if (node.sup) result.push(["sup", node.sup]);
      if (node.sub) result.push(["sub", node.sub]);
      return result;
    }
    case "sqrt":
      return [["radicand", node.radicand]];
    case "paren":
      return [["body", node.body]];
    default:
      return [];
  }
};

export const findRowOwner = (root: Row, target: Row): RowOwner | undefined => {
  for (let index = 0; index < root.children.length; index++) {
    const node = root.children[index]!;
    for (const [field, child] of childRows(node)) {
      if (child === target) return { node, parent: root, index, field };
      const nested = findRowOwner(child, target);
      if (nested) return nested;
    }
  }
};
